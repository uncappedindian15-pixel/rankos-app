-- Freemium access & transparency: server-side test payload authorization.
-- Applied separately from content designation so missing PYQ content cannot be
-- hidden by a migration that appears to succeed.

ALTER TABLE public.tests
  ADD COLUMN IF NOT EXISTS is_free boolean DEFAULT false;
ALTER TABLE public.tests
  ALTER COLUMN is_free SET DEFAULT false;

-- Explicit is_free=true/false always wins. A legacy NULL, missing row, title,
-- chapter, paper number, or array position is never evidence of free access.
CREATE OR REPLACE FUNCTION public.test_row_is_free(p_test_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COALESCE(t.is_free, false)
  FROM public.tests AS t
  WHERE t.id = p_test_id;
$function$;

REVOKE ALL ON FUNCTION public.test_row_is_free(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.test_row_is_free(uuid) TO anon, authenticated;

-- Metadata remains visible on tests. Only question payloads are restricted.
-- The old free_beta branch is intentionally not carried forward.
DROP POLICY IF EXISTS payloads_select_published_or_admin ON public.test_payloads;
CREATE POLICY payloads_select_published_or_admin
ON public.test_payloads
FOR SELECT
TO public
USING (
  public.is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.tests AS t
    WHERE t.id = test_payloads.test_id
      AND t.is_published = true
      AND (
        public.test_row_is_free(t.id) = true
        OR public.has_active_pass() = true
      )
  )
);

-- Keep the live grading function's ownership and first-attempt safeguards;
-- replace only its test-access predicate with the same server-side rule.
CREATE OR REPLACE FUNCTION public.grade_attempt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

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

  SELECT positive_marks, negative_marks, is_published
  INTO v_test
  FROM public.tests
  WHERE id = NEW.test_id;

  IF NOT FOUND OR NOT COALESCE(
    public.is_admin()
    OR (
      v_test.is_published
      AND (
        public.test_row_is_free(NEW.test_id) = true
        OR public.has_active_pass() = true
      )
    ),
    false
  ) THEN
    RAISE EXCEPTION 'No access to this test.';
  END IF;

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
$function$;

-- Solutions are available only for the caller's own completed attempt. The
-- existing RPC already implements that check; make its grants explicit.
REVOKE EXECUTE ON FUNCTION public.get_attempt_solutions(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_solutions(uuid) TO authenticated;

-- Mistake Vault is own-row data, never Pass-gated. Recreate the existing
-- policy explicitly so this migration documents and preserves that contract.
ALTER TABLE public.mistake_vault ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS mistakes_own_all ON public.mistake_vault;
CREATE POLICY mistakes_own_all
ON public.mistake_vault
FOR ALL
TO public
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
