-- Derive real-attempt XP from the server-graded attempt, not the browser.
-- The signature is unchanged for deployed clients; p_earned_xp is deprecated
-- and ignored. The grade_attempt trigger remains the score/access boundary.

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
  v_answer_values jsonb := CASE
    WHEN jsonb_typeof(v_answers -> 'answers') = 'object' THEN v_answers -> 'answers'
    ELSE '{}'::jsonb
  END;
  v_payload_hash text := md5(jsonb_build_object(
    'testId', p_test_id,
    'answers', v_answer_values
  )::text);
  v_attempt record;
  v_reward record;
  v_attempt_id uuid;
  v_status text;
  v_reward_test_id uuid;
  v_reward_answers jsonb;
  v_correct_count integer;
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
  -- Retain the old argument's shape for compatibility, but never trust it as
  -- proof of a reward. The value is deliberately not read below.
  IF v_kind NOT IN ('official', 'reattempt', 'practice', 'sprint', 'mistake_drill') THEN
    RAISE EXCEPTION 'Invalid attempt kind' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(v_answers) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Answers must be a JSON object' USING ERRCODE = '22023';
  END IF;
  v_answers := v_answers || jsonb_build_object('clientId', v_client_id);

  -- Real and synthetic rewards share this lock and ledger key namespace.
  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || v_client_id, 0));

  SELECT * INTO v_reward
  FROM public.attempt_rewards
  WHERE user_id = v_uid AND client_attempt_id = v_client_id
  FOR UPDATE;
  IF FOUND THEN
    IF v_reward.attempt_id IS NULL THEN
      RAISE EXCEPTION 'Client attempt id belongs to a synthetic reward' USING ERRCODE = '22023';
    END IF;
    SELECT a.test_id, a.answers_json INTO v_reward_test_id, v_reward_answers
    FROM public.attempts AS a
    WHERE a.id = v_reward.attempt_id AND a.user_id = v_uid;
    IF NOT FOUND OR v_reward_test_id IS DISTINCT FROM p_test_id THEN
      RAISE EXCEPTION 'Client attempt id test mismatch' USING ERRCODE = '22023';
    END IF;
    IF p_attempt_db_id IS NOT NULL AND v_reward.attempt_id IS DISTINCT FROM p_attempt_db_id THEN
      RAISE EXCEPTION 'Attempt id mismatch' USING ERRCODE = '22023';
    END IF;
    IF v_reward.payload_hash IS NOT NULL
      AND v_reward.payload_hash IS DISTINCT FROM v_payload_hash THEN
      RAISE EXCEPTION 'Client attempt payload mismatch' USING ERRCODE = '22023';
    END IF;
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
      -- Legacy completed rows predate the reward ledger. Never grant their XP
      -- again, and do not accept a different answer payload under the same id.
      v_reward_answers := CASE
        WHEN jsonb_typeof(v_attempt.answers_json -> 'answers') = 'object'
          THEN v_attempt.answers_json -> 'answers'
        ELSE NULL
      END;
      IF v_reward_answers IS NOT NULL
        AND md5(jsonb_build_object('testId', v_attempt.test_id, 'answers', v_reward_answers)::text)
          IS DISTINCT FROM v_payload_hash THEN
        RAISE EXCEPTION 'Client attempt payload mismatch' USING ERRCODE = '22023';
      END IF;
      INSERT INTO public.attempt_rewards (
        user_id, client_attempt_id, attempt_id, xp_granted, payload_hash
      ) VALUES (
        v_uid, v_client_id, v_attempt.id, 0,
        CASE
          WHEN v_reward_answers IS NULL THEN v_payload_hash
          ELSE md5(jsonb_build_object('testId', v_attempt.test_id, 'answers', v_reward_answers)::text)
        END
      );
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

  -- Read the grade produced by trg_grade_attempt. The browser cannot choose a
  -- larger reward by changing p_earned_xp; the existing daily cap still applies.
  SELECT correct_count INTO v_correct_count
  FROM public.attempts
  WHERE id = v_attempt_id AND user_id = v_uid;
  v_xp_requested := least(50 + greatest(coalesce(v_correct_count, 0), 0) * 10, 10000);

  IF v_xp_requested > 0 THEN
    SELECT total_xp INTO v_old_xp FROM public.profiles WHERE id = v_uid FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'P0002';
    END IF;
    UPDATE public.profiles
    SET total_xp = total_xp + v_xp_requested
    WHERE id = v_uid
    RETURNING total_xp INTO v_new_xp;
    v_xp_granted := greatest(0, v_new_xp - v_old_xp);
    v_total_xp := v_new_xp;
  ELSE
    SELECT total_xp INTO v_total_xp FROM public.profiles WHERE id = v_uid;
  END IF;

  INSERT INTO public.attempt_rewards (
    user_id, client_attempt_id, attempt_id, xp_granted, payload_hash
  ) VALUES (
    v_uid, v_client_id, v_attempt_id, v_xp_granted, v_payload_hash
  );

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
