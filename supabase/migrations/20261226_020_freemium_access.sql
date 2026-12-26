-- RankVolt freemium access + free post-attempt review
-- Status: deployment review file — 2026-12-26
--
-- This file contains schema/RLS/RPC changes only. It deliberately does NOT
-- update any tests row, publish a draft, or select AFCAT/ICG free content.
-- Free-content selection and backfill remain a separate owner-approved task.
-- The live project was audited read-only before writing this file.
--
-- Access matrix mirrored from src/core/pass.js:
--   owner OR active Pass OR explicit free test row
-- free_beta is not an entitlement. Published test metadata remains visible so
-- locked cards can show title/exam/type/question count/duration/lock state.

-- ---------------------------------------------------------------------------
-- 1. Verified tests table: add the flag only if a future schema lacks it.
--    The audited live columns on tests, notes and flashcard_decks are all
--    boolean NOT NULL DEFAULT false. Keep that safe paid-by-default shape; do
--    not drop NOT NULL or backfill/reclassify any AFCAT/ICG content here.
-- ---------------------------------------------------------------------------
ALTER TABLE public.tests
  ADD COLUMN IF NOT EXISTS is_free boolean NOT NULL DEFAULT false;
ALTER TABLE public.tests
  ALTER COLUMN is_free SET DEFAULT false;

-- ---------------------------------------------------------------------------
-- 2. Explicit free flag only on the server.
--    The live tests/notes/decks flags are NOT NULL. A null value in a future
--    legacy schema fails closed; titles, slugs, IDs, block_number, and list or
--    registry positions are never entitlement authority. Client-side stable
--    numeric aliases are persisted by the admin as an explicit is_free flag
--    before they can authorize a server payload. No content backfill occurs.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.test_is_free(
  p_is_free boolean
)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(p_is_free, false);
$$;

-- ---------------------------------------------------------------------------
-- 3. Published metadata is public; question bodies are free/Pass only.
-- ---------------------------------------------------------------------------
-- Keep the boundary explicit even if a future schema has RLS disabled.
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_payloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_decks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tests_select_published_or_admin ON public.tests;
CREATE POLICY tests_select_published_or_admin
ON public.tests
FOR SELECT
TO public
USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS payloads_select_published_or_admin ON public.test_payloads;
CREATE POLICY payloads_select_published_or_admin
ON public.test_payloads
FOR SELECT
TO public
USING (
  public.is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.tests t
    WHERE t.id = test_payloads.test_id
      AND t.is_published = true
      AND (
        public.test_is_free(t.is_free)
        OR public.has_active_pass()
      )
  )
);

-- Notes and decks use the same strict rule; free_beta no longer opens paid
-- bodies. Their live flags are NOT NULL, so only an explicit true (or an active
-- Pass/admin) authorizes the row. No legacy content is inferred or backfilled.
DROP POLICY IF EXISTS notes_select_published_or_admin ON public.notes;
CREATE POLICY notes_select_published_or_admin
ON public.notes
FOR SELECT
TO public
USING (
  public.is_admin()
  OR (
    is_published = true
    AND (is_free = true OR public.has_active_pass())
  )
);

DROP POLICY IF EXISTS flashcard_decks_read_published ON public.flashcard_decks;
CREATE POLICY flashcard_decks_read_published
ON public.flashcard_decks
FOR SELECT
TO public
USING (
  public.is_admin()
  OR (
    is_published = true
    AND (is_free = true OR public.has_active_pass())
  )
);

-- attempts_own_all and mistake_vault's mistakes_own_all already enforce
-- auth.uid()=user_id for SELECT/INSERT/UPDATE/DELETE. They remain unchanged so
-- an authenticated non-paid student can save/view/re-attempt/practice Mistake
-- Vault items and read their own attempts/analytics without a Pass RLS error.

-- ---------------------------------------------------------------------------
-- 4. Free Solutions/Analysis RPC for the caller's own completed attempt.
--    Ordinary test_payloads remains locked for a paid test. This RPC returns
--    question review/solution data only after proving ownership + completed
--    status; it never accepts another user's attempt id.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_attempt_solutions(p_test_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt_id uuid;
  v_raw jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT a.id INTO v_attempt_id
  FROM public.attempts a
  JOIN public.tests t ON t.id = a.test_id
  WHERE a.test_id = p_test_id
    AND a.user_id = auth.uid()
    AND a.status = 'completed'
    AND (t.is_published = true OR public.is_admin())
  ORDER BY a.completed_at DESC NULLS LAST, a.created_at DESC
  LIMIT 1;

  IF v_attempt_id IS NULL THEN
    RAISE EXCEPTION 'Completed attempt not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT questions_json INTO v_raw
  FROM public.test_payloads
  WHERE test_id = p_test_id;

  IF v_raw IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  RETURN CASE
    WHEN jsonb_typeof(v_raw) = 'array' THEN v_raw
    WHEN jsonb_typeof(v_raw -> 'questions') = 'array' THEN v_raw -> 'questions'
    ELSE '[]'::jsonb
  END;
END;
$$;

REVOKE ALL ON FUNCTION public.get_attempt_solutions(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_attempt_solutions(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- 5. Keep server grading on the same boundary. Without this replacement the
--    older trigger would still honor the legacy free_beta payload bypass.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.grade_attempt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_test RECORD;
  v_raw JSONB;
  v_questions JSONB;
  v_answers JSONB;
  v_total INT;
  v_answered INT;
  v_correct INT;
  v_pos NUMERIC;
  v_neg NUMERIC;
  v_first_attempt_rows INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    -- Never let a missing end-user JWT bypass grading or ownership checks.
    -- Service-role writes must use an explicitly reviewed administrative path.
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  -- Defense in depth in addition to attempts_own_all: a trigger must not
  -- grade another user's row even if a future policy is accidentally relaxed.
  IF TG_OP = 'INSERT' AND NEW.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Attempt owner mismatch' USING ERRCODE = '42501';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Attempt owner mismatch' USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'completed' THEN
      RETURN NULL;
    END IF;
    NEW.user_id := OLD.user_id;
    NEW.test_id := OLD.test_id;
  END IF;

  NEW.score := 0;
  NEW.max_score := 0;
  NEW.accuracy := 0;
  NEW.correct_count := 0;
  NEW.wrong_count := 0;
  NEW.unattempted_count := 0;
  NEW.is_first_attempt := false;

  -- Authorize both opening and completing an attempt. Otherwise a client could
  -- create an in_progress paid attempt and wait until completion to bypass RLS.
  SELECT positive_marks, negative_marks, is_published, is_free, content_type, slug, title
  INTO v_test
  FROM public.tests
  WHERE id = NEW.test_id;

  IF NOT FOUND OR NOT COALESCE(
    public.is_admin()
    OR (
      v_test.is_published
      AND (
        public.test_is_free(v_test.is_free)
        OR public.has_active_pass()
      )
    ),
    false
  ) THEN
    RAISE EXCEPTION 'No access to this test.';
  END IF;

  -- NULL is not a completed attempt either; never grade an unknown status.
  IF NEW.status IS DISTINCT FROM 'completed' THEN
    NEW.completed_at := NULL;
    RETURN NEW;
  END IF;

  SELECT questions_json INTO v_raw FROM public.test_payloads WHERE test_id = NEW.test_id;
  v_questions := CASE
    WHEN jsonb_typeof(v_raw) = 'array' THEN v_raw
    WHEN jsonb_typeof(v_raw -> 'questions') = 'array' THEN v_raw -> 'questions'
    ELSE '[]'::jsonb
  END;
  v_answers := CASE
    WHEN jsonb_typeof(NEW.answers_json -> 'answers') = 'object' THEN NEW.answers_json -> 'answers'
    ELSE '{}'::jsonb
  END;

  SELECT count(*),
         count(*) FILTER (WHERE jsonb_typeof(v_answers -> (q ->> 'id')) = 'number'),
         count(*) FILTER (WHERE v_answers -> (q ->> 'id') = q -> 'correct_index')
  INTO v_total, v_answered, v_correct
  FROM jsonb_array_elements(v_questions) AS q;

  v_pos := COALESCE(v_test.positive_marks, 1);
  v_neg := COALESCE(v_test.negative_marks, 0);

  NEW.correct_count := v_correct;
  NEW.wrong_count := v_answered - v_correct;
  NEW.unattempted_count := v_total - v_answered;
  NEW.score := round(v_correct * v_pos - (v_answered - v_correct) * v_neg, 2);
  NEW.max_score := round(v_total * v_pos, 2);
  NEW.accuracy := CASE WHEN v_answered > 0 THEN round(100.0 * v_correct / v_answered) ELSE 0 END;
  NEW.time_taken_sec := GREATEST(COALESCE(NEW.time_taken_sec, 0), v_answered);
  NEW.completed_at := now();
  NEW.answers_json := COALESCE(NEW.answers_json, '{}'::jsonb) || jsonb_build_object(
    'scorePct', CASE WHEN NEW.max_score > 0 THEN GREATEST(0, round(100 * NEW.score / NEW.max_score)) ELSE 0 END
  );

  IF NEW.attempt_kind = 'official' THEN
    INSERT INTO public.first_attempts (user_id, test_id, attempt_id)
    VALUES (NEW.user_id, NEW.test_id, NEW.id)
    ON CONFLICT (user_id, test_id) DO NOTHING;
    GET DIAGNOSTICS v_first_attempt_rows = ROW_COUNT;
    NEW.is_first_attempt := v_first_attempt_rows = 1;
  END IF;

  RETURN NEW;
END;
$$;

-- No payment, Razorpay, webhook, subscription, AFCAT, or ICG content statement
-- is present in this migration.
