-- Exact-attempt history, reward identity hardening, and verified synthetic drills.
-- Product decisions: deleted tests keep their existing cascade behavior; real
-- test XP remains client-supplied; synthetic XP is derived only after the
-- server verifies every source payload and grades the submitted answers.
-- Draft 061 is deliberately not applied or altered by this migration.

ALTER TABLE public.attempt_rewards
  ADD COLUMN IF NOT EXISTS payload_hash text;
ALTER TABLE public.attempt_rewards
  ADD COLUMN IF NOT EXISTS result_json jsonb;

-- Review one specific owned attempt, rather than whichever completed attempt
-- happens to be newest for a test. There is intentionally no tests join: an
-- owned attempt remains reviewable after its paper becomes paid/unpublished.
-- If the test is deleted, the existing attempts cascade removes the attempt.
CREATE OR REPLACE FUNCTION public.get_attempt_solutions_for_attempt(p_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_test_id uuid;
  v_raw jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT a.test_id INTO v_test_id
  FROM public.attempts AS a
  WHERE a.id = p_attempt_id
    AND a.user_id = auth.uid()
    AND a.status = 'completed';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Completed attempt not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT questions_json INTO v_raw
  FROM public.test_payloads
  WHERE test_id = v_test_id;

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

REVOKE ALL ON FUNCTION public.get_attempt_solutions_for_attempt(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_solutions_for_attempt(uuid) TO authenticated;

-- Complete a real test attempt and award its XP in one transaction. The
-- grade_attempt trigger remains the server-side score/access boundary. XP is
-- intentionally still the client-supplied product amount, but the retry ledger
-- now rejects cross-test, cross-attempt, cross-type, and changed-payload reuse.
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

-- Verified synthetic completion. The client supplies only a synthetic test id,
-- answer values, and source-question identifiers. It does not supply access
-- flags, answer keys, scores, or XP. Every source row and payload is read again
-- inside this security-definer transaction under the same access rule as the
-- real grader. The own-row Mistake Vault display policy is not changed.
CREATE OR REPLACE FUNCTION public.complete_synthetic_attempt_verified(
  p_client_attempt_id text,
  p_attempt_json jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_client_id text := nullif(btrim(coalesce(p_client_attempt_id, '')), '');
  v_test_id text := nullif(btrim(coalesce(p_attempt_json ->> 'testId', '')), '');
  v_answers jsonb := CASE
    WHEN jsonb_typeof(p_attempt_json -> 'answers') = 'object' THEN p_attempt_json -> 'answers'
    ELSE NULL
  END;
  v_sources jsonb := p_attempt_json -> 'questionSources';
  v_payload_hash text;
  v_reward record;
  v_source record;
  v_source_entry jsonb;
  v_raw jsonb;
  v_questions jsonb;
  v_question jsonb;
  v_answer jsonb;
  v_source_id uuid;
  v_source_text text;
  v_drill_id text;
  v_source_question_id text;
  v_source_key text;
  v_seen_drill_ids text[] := '{}';
  v_seen_source_keys text[] := '{}';
  v_index integer := 0;
  v_total integer := 0;
  v_answered integer := 0;
  v_correct integer := 0;
  v_wrong integer := 0;
  v_score numeric := 0;
  v_max_score numeric := 0;
  v_pos numeric;
  v_neg numeric;
  v_accuracy integer;
  v_xp_requested integer;
  v_old_xp integer;
  v_new_xp integer;
  v_total_xp integer;
  v_xp_granted integer := 0;
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF v_client_id IS NULL OR char_length(v_client_id) > 200 THEN
    RAISE EXCEPTION 'A valid client attempt id is required' USING ERRCODE = '22023';
  END IF;
  IF v_test_id IS NULL OR NOT (
    v_test_id LIKE 'custom-%'
    OR v_test_id LIKE 'weak-drill-%'
    OR v_test_id = 'mistakes-practice'
    OR v_test_id LIKE 'mistakes-practice-%'
  ) THEN
    RAISE EXCEPTION 'Invalid synthetic test id' USING ERRCODE = '22023';
  END IF;
  IF v_answers IS NULL OR jsonb_typeof(v_sources) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'A source manifest array and answer object are required' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(v_sources) = 0 OR jsonb_array_length(v_sources) > 1000 THEN
    RAISE EXCEPTION 'A non-empty source manifest is required' USING ERRCODE = '22023';
  END IF;

  v_payload_hash := md5(jsonb_build_object(
    'testId', v_test_id,
    'answers', v_answers,
    'questionSources', v_sources
  )::text);

  -- Use the same lock as complete_test_attempt so a real/synthetic id collision
  -- cannot race two reward-ledger inserts.
  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || v_client_id, 0));
  SELECT * INTO v_reward
  FROM public.attempt_rewards
  WHERE user_id = v_uid AND client_attempt_id = v_client_id
  FOR UPDATE;
  IF FOUND THEN
    IF v_reward.attempt_id IS NOT NULL THEN
      RAISE EXCEPTION 'Client attempt id belongs to a real attempt' USING ERRCODE = '22023';
    END IF;
    IF v_reward.payload_hash IS NOT NULL
      AND v_reward.payload_hash IS DISTINCT FROM v_payload_hash THEN
      RAISE EXCEPTION 'Client attempt payload mismatch' USING ERRCODE = '22023';
    END IF;
    SELECT total_xp INTO v_total_xp FROM public.profiles WHERE id = v_uid;
    RETURN coalesce(v_reward.result_json, '{}'::jsonb) || jsonb_build_object(
      'ok', true,
      'attempt_id', null,
      'xp_granted', v_reward.xp_granted,
      'total_xp', v_total_xp,
      'already_completed', true
    );
  END IF;

  WHILE v_index < jsonb_array_length(v_sources) LOOP
    v_source_entry := v_sources -> v_index;
    v_drill_id := nullif(btrim(coalesce(v_source_entry ->> 'id', '')), '');
    v_source_text := nullif(btrim(coalesce(v_source_entry ->> 'sourceTestId', '')), '');
    v_source_question_id := nullif(btrim(coalesce(v_source_entry ->> 'sourceQuestionId', '')), '');
    IF v_drill_id IS NULL OR v_source_text IS NULL OR v_source_question_id IS NULL THEN
      RAISE EXCEPTION 'Incomplete source manifest' USING ERRCODE = '22023';
    END IF;
    BEGIN
      v_source_id := v_source_text::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'Invalid source test id' USING ERRCODE = '22023';
    END;
    v_source_key := v_source_id::text || ':' || v_source_question_id;
    IF v_drill_id = ANY(v_seen_drill_ids) OR v_source_key = ANY(v_seen_source_keys) THEN
      RAISE EXCEPTION 'Duplicate source manifest entry' USING ERRCODE = '22023';
    END IF;
    v_seen_drill_ids := array_append(v_seen_drill_ids, v_drill_id);
    v_seen_source_keys := array_append(v_seen_source_keys, v_source_key);

    -- Re-read current source metadata; never trust sourceTests/is_free from the
    -- browser. The original payload is the only grading key.
    SELECT positive_marks, negative_marks, is_published INTO v_source
    FROM public.tests
    WHERE id = v_source_id;
    IF NOT FOUND OR NOT COALESCE(
      public.is_admin()
      OR (
        v_source.is_published
        AND (
          public.test_row_is_free(v_source_id) = true
          OR public.has_active_pass() = true
        )
      ),
      false
    ) THEN
      RAISE EXCEPTION 'No access to source test' USING ERRCODE = '42501';
    END IF;

    SELECT questions_json INTO v_raw
    FROM public.test_payloads
    WHERE test_id = v_source_id;
    IF v_raw IS NULL THEN
      RAISE EXCEPTION 'Source payload not found' USING ERRCODE = 'P0002';
    END IF;
    v_questions := CASE
      WHEN jsonb_typeof(v_raw) = 'array' THEN v_raw
      WHEN jsonb_typeof(v_raw -> 'questions') = 'array' THEN v_raw -> 'questions'
      ELSE NULL
    END;
    IF jsonb_typeof(v_questions) IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'Source payload is not a question array' USING ERRCODE = 'P0002';
    END IF;

    SELECT q.value INTO v_question
    FROM jsonb_array_elements(v_questions) AS q(value)
    WHERE q.value ->> 'id' = v_source_question_id
    LIMIT 1;
    IF v_question IS NULL OR jsonb_typeof(v_question -> 'correct_index') IS DISTINCT FROM 'number' THEN
      RAISE EXCEPTION 'Source question or answer key not found' USING ERRCODE = 'P0002';
    END IF;

    v_pos := coalesce(v_source.positive_marks, 1);
    v_neg := coalesce(v_source.negative_marks, 0);
    v_max_score := v_max_score + v_pos;
    v_total := v_total + 1;
    v_answer := v_answers -> v_drill_id;
    IF jsonb_typeof(v_answer) = 'number' THEN
      v_answered := v_answered + 1;
      IF v_answer = v_question -> 'correct_index' THEN
        v_correct := v_correct + 1;
        v_score := v_score + v_pos;
      ELSE
        v_wrong := v_wrong + 1;
        v_score := v_score - v_neg;
      END IF;
    END IF;
    v_index := v_index + 1;
  END LOOP;

  -- Answers outside the declared drill manifest are rejected rather than
  -- silently ignored, which could otherwise inflate a verified result.
  IF EXISTS (
    SELECT 1 FROM jsonb_object_keys(v_answers) AS answer_key(value)
    WHERE NOT (answer_key.value = ANY(v_seen_drill_ids))
  ) THEN
    RAISE EXCEPTION 'Answer does not belong to the source manifest' USING ERRCODE = '22023';
  END IF;

  v_accuracy := CASE WHEN v_answered > 0 THEN round(100.0 * v_correct / v_answered) ELSE 0 END;
  v_xp_requested := least(50 + v_correct * 10, 10000);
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

  v_result := jsonb_build_object(
    'verified', true,
    'test_id', v_test_id,
    'score', v_score,
    'max_score', v_max_score,
    'accuracy', v_accuracy,
    'correct_count', v_correct,
    'wrong_count', v_wrong,
    'unattempted_count', v_total - v_answered
  );
  INSERT INTO public.attempt_rewards (
    user_id, client_attempt_id, attempt_id, xp_granted, payload_hash, result_json
  ) VALUES (
    v_uid, v_client_id, null, v_xp_granted, v_payload_hash, v_result
  );

  RETURN v_result || jsonb_build_object(
    'ok', true,
    'attempt_id', null,
    'xp_granted', v_xp_granted,
    'total_xp', v_total_xp,
    'already_completed', false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.complete_synthetic_attempt_verified(text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_synthetic_attempt_verified(text, jsonb) TO authenticated;

-- The old endpoint accepted an arbitrary browser XP amount. Keep it in migration
-- history for auditability, but make it unavailable to every client role.
REVOKE ALL ON FUNCTION public.complete_synthetic_attempt(text, integer) FROM PUBLIC, anon, authenticated;
