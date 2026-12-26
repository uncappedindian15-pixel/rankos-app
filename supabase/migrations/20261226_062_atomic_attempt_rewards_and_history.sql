-- Atomic attempt completion, retry-safe XP, and ownership-only historical review.
-- This migration does not designate content as free, change payments, or apply
-- the separate owner-review draft 20261226_061_designate_free_full_mocks.sql.

-- Explicit flags are the only source of free access. In particular, do not
-- infer that the first full paper in a group is free when a legacy row is NULL.
CREATE OR REPLACE FUNCTION public.test_row_is_free(p_test_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT COALESCE(t.is_free, false)
  FROM public.tests AS t
  WHERE t.id = p_test_id;
$function$;

REVOKE ALL ON FUNCTION public.test_row_is_free(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.test_row_is_free(uuid) TO anon, authenticated;

-- A completed attempt belongs to its owner even after its paper is unpublished
-- or becomes paid. Do not join tests here: tests_select_published_or_admin and
-- payload RLS are current-access rules, not historical-ownership rules. The
-- security-definer function has already established ownership below before it
-- reads the payload. Deleted tests still cascade their attempts, so there is no
-- orphaned attempt to expose in that case.
CREATE OR REPLACE FUNCTION public.get_attempt_solutions(p_test_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_attempt_id uuid;
  v_raw jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT a.id INTO v_attempt_id
  FROM public.attempts AS a
  WHERE a.test_id = p_test_id
    AND a.user_id = auth.uid()
    AND a.status = 'completed'
  ORDER BY a.completed_at DESC NULLS LAST, a.created_at DESC, a.id DESC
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
$function$;

REVOKE ALL ON FUNCTION public.get_attempt_solutions(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_solutions(uuid) TO authenticated;

-- The reward ledger is private to the database. A row is the transaction's
-- idempotency record: the attempt and the XP update either both commit or both
-- roll back. No direct client grants or RLS policies are needed.
CREATE TABLE IF NOT EXISTS public.attempt_rewards (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_attempt_id text NOT NULL,
  attempt_id uuid,
  xp_granted integer NOT NULL DEFAULT 0 CHECK (xp_granted >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, client_attempt_id)
);
ALTER TABLE public.attempt_rewards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.attempt_rewards FROM PUBLIC, anon, authenticated;

-- Complete a real test attempt and award its XP in one transaction. The existing
-- grade_attempt trigger remains the server-side grader and access check. A
-- completed row without a ledger row is treated as an already-processed legacy
-- submission, never as proof that XP still needs to be granted again.
CREATE OR REPLACE FUNCTION public.complete_test_attempt(
  p_test_id uuid,
  p_attempt_db_id uuid,
  p_client_attempt_id text,
  p_answers_json jsonb,
  p_earned_xp integer,
  p_attempt_kind text,
  p_time_taken_sec integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_client_id text := nullif(btrim(coalesce(p_client_attempt_id, '')), '');
  v_kind text := coalesce(p_attempt_kind, 'official');
  v_answers jsonb := coalesce(p_answers_json, '{}'::jsonb);
  v_attempt record;
  v_reward record;
  v_attempt_id uuid;
  v_status text;
  v_old_xp integer;
  v_new_xp integer;
  v_total_xp integer;
  v_xp_requested integer;
  v_xp_granted integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_test_id IS NULL THEN
    RAISE EXCEPTION 'Test id required' USING ERRCODE = '22023';
  END IF;
  IF v_client_id IS NULL OR char_length(v_client_id) > 200 THEN
    RAISE EXCEPTION 'A valid client attempt id is required' USING ERRCODE = '22023';
  END IF;
  IF p_earned_xp IS NOT NULL AND (p_earned_xp < 0 OR p_earned_xp > 10000) THEN
    RAISE EXCEPTION 'Invalid XP amount' USING ERRCODE = '22023';
  END IF;
  IF v_kind NOT IN ('official', 'reattempt', 'practice', 'sprint', 'mistake_drill') THEN
    RAISE EXCEPTION 'Invalid attempt kind' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(v_answers) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Answers must be a JSON object' USING ERRCODE = '22023';
  END IF;
  v_xp_requested := coalesce(p_earned_xp, 0);
  v_answers := v_answers || jsonb_build_object('clientId', v_client_id);

  -- Serialize retries for the same client attempt, including concurrent tabs.
  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || v_client_id, 0));

  SELECT * INTO v_reward
  FROM public.attempt_rewards
  WHERE user_id = v_uid AND client_attempt_id = v_client_id
  FOR UPDATE;
  IF FOUND THEN
    SELECT total_xp INTO v_total_xp FROM public.profiles WHERE id = v_uid;
    RETURN jsonb_build_object(
      'ok', true,
      'attempt_id', v_reward.attempt_id,
      'xp_granted', v_reward.xp_granted,
      'total_xp', v_total_xp,
      'already_completed', true
    );
  END IF;

  -- Prefer the stable client id, then the in-progress database row used by
  -- beginAttempt. Never complete a row belonging to another test or owner.
  SELECT * INTO v_attempt
  FROM public.attempts
  WHERE user_id = v_uid AND client_attempt_id = v_client_id
  FOR UPDATE;
  IF NOT FOUND AND p_attempt_db_id IS NOT NULL THEN
    SELECT * INTO v_attempt
    FROM public.attempts
    WHERE id = p_attempt_db_id AND user_id = v_uid
    FOR UPDATE;
  END IF;

  IF FOUND THEN
    IF v_attempt.test_id IS DISTINCT FROM p_test_id THEN
      RAISE EXCEPTION 'Attempt test mismatch' USING ERRCODE = '22023';
    END IF;
    IF p_attempt_db_id IS NOT NULL AND v_attempt.id IS DISTINCT FROM p_attempt_db_id THEN
      RAISE EXCEPTION 'Attempt id mismatch' USING ERRCODE = '22023';
    END IF;
    IF v_attempt.client_attempt_id IS NOT NULL
      AND v_attempt.client_attempt_id IS DISTINCT FROM v_client_id THEN
      RAISE EXCEPTION 'Attempt client id mismatch' USING ERRCODE = '22023';
    END IF;
    IF v_attempt.status = 'completed' THEN
      -- Legacy rows predate the reward ledger. Do not guess that their XP was
      -- missed and grant a second reward on a retry.
      INSERT INTO public.attempt_rewards (user_id, client_attempt_id, attempt_id, xp_granted)
      VALUES (v_uid, v_client_id, v_attempt.id, 0);
      SELECT total_xp INTO v_total_xp FROM public.profiles WHERE id = v_uid;
      RETURN jsonb_build_object(
        'ok', true,
        'attempt_id', v_attempt.id,
        'xp_granted', 0,
        'total_xp', v_total_xp,
        'already_completed', true
      );
    END IF;
    IF v_attempt.status IS DISTINCT FROM 'in_progress' THEN
      RAISE EXCEPTION 'Attempt is not resumable' USING ERRCODE = '22023';
    END IF;

    UPDATE public.attempts
    SET status = 'completed',
        client_attempt_id = v_client_id,
        answers_json = v_answers,
        attempt_kind = v_kind,
        time_taken_sec = greatest(coalesce(p_time_taken_sec, 0), 0),
        remaining_sec = null
    WHERE id = v_attempt.id AND user_id = v_uid AND status = 'in_progress'
    RETURNING id, status INTO v_attempt_id, v_status;
  ELSE
    INSERT INTO public.attempts (
      user_id, test_id, status, client_attempt_id, answers_json,
      attempt_kind, time_taken_sec, remaining_sec
    ) VALUES (
      v_uid, p_test_id, 'completed', v_client_id, v_answers,
      v_kind, greatest(coalesce(p_time_taken_sec, 0), 0), null
    )
    RETURNING id, status INTO v_attempt_id, v_status;
  END IF;

  IF v_attempt_id IS NULL OR v_status IS DISTINCT FROM 'completed' THEN
    RAISE EXCEPTION 'Attempt could not be completed' USING ERRCODE = 'P0001';
  END IF;

  IF v_xp_requested > 0 THEN
    SELECT total_xp INTO v_old_xp FROM public.profiles WHERE id = v_uid FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'P0002';
    END IF;
    UPDATE public.profiles
    SET total_xp = total_xp + LEAST(v_xp_requested, 10000)
    WHERE id = v_uid
    RETURNING total_xp INTO v_new_xp;
    v_xp_granted := greatest(0, v_new_xp - v_old_xp);
    v_total_xp := v_new_xp;
  ELSE
    SELECT total_xp INTO v_total_xp FROM public.profiles WHERE id = v_uid;
  END IF;

  INSERT INTO public.attempt_rewards (user_id, client_attempt_id, attempt_id, xp_granted)
  VALUES (v_uid, v_client_id, v_attempt_id, v_xp_granted);

  RETURN jsonb_build_object(
    'ok', true,
    'attempt_id', v_attempt_id,
    'xp_granted', v_xp_granted,
    'total_xp', v_total_xp,
    'already_completed', false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.complete_test_attempt(uuid, uuid, text, jsonb, integer, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_test_attempt(uuid, uuid, text, jsonb, integer, text, integer) TO authenticated;

-- Synthetic drills have no row in attempts because their ids are not database
-- test ids. This ledger still makes their XP retry-safe without inventing a
-- fake test row or weakening source-paper access checks in the client.
CREATE OR REPLACE FUNCTION public.complete_synthetic_attempt(
  p_client_attempt_id text,
  p_earned_xp integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_client_id text := nullif(btrim(coalesce(p_client_attempt_id, '')), '');
  v_reward record;
  v_old_xp integer;
  v_new_xp integer;
  v_total_xp integer;
  v_xp_requested integer;
  v_xp_granted integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF v_client_id IS NULL OR char_length(v_client_id) > 200 THEN
    RAISE EXCEPTION 'A valid client attempt id is required' USING ERRCODE = '22023';
  END IF;
  IF p_earned_xp IS NOT NULL AND (p_earned_xp < 0 OR p_earned_xp > 10000) THEN
    RAISE EXCEPTION 'Invalid XP amount' USING ERRCODE = '22023';
  END IF;
  v_xp_requested := coalesce(p_earned_xp, 0);

  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text || ':synthetic:' || v_client_id, 0));
  SELECT * INTO v_reward
  FROM public.attempt_rewards
  WHERE user_id = v_uid AND client_attempt_id = v_client_id
  FOR UPDATE;
  IF FOUND THEN
    SELECT total_xp INTO v_total_xp FROM public.profiles WHERE id = v_uid;
    RETURN jsonb_build_object(
      'ok', true,
      'attempt_id', null,
      'xp_granted', v_reward.xp_granted,
      'total_xp', v_total_xp,
      'already_completed', true
    );
  END IF;

  IF v_xp_requested > 0 THEN
    SELECT total_xp INTO v_old_xp FROM public.profiles WHERE id = v_uid FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'P0002';
    END IF;
    UPDATE public.profiles
    SET total_xp = total_xp + LEAST(v_xp_requested, 10000)
    WHERE id = v_uid
    RETURNING total_xp INTO v_new_xp;
    v_xp_granted := greatest(0, v_new_xp - v_old_xp);
    v_total_xp := v_new_xp;
  ELSE
    SELECT total_xp INTO v_total_xp FROM public.profiles WHERE id = v_uid;
  END IF;

  INSERT INTO public.attempt_rewards (user_id, client_attempt_id, attempt_id, xp_granted)
  VALUES (v_uid, v_client_id, null, v_xp_granted);

  RETURN jsonb_build_object(
    'ok', true,
    'attempt_id', null,
    'xp_granted', v_xp_granted,
    'total_xp', v_total_xp,
    'already_completed', false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.complete_synthetic_attempt(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_synthetic_attempt(text, integer) TO authenticated;
