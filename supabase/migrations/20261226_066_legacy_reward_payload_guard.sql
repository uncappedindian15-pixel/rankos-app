-- Reject retries of pre-hash reward rows when the original payload cannot be
-- proven unchanged. New reward rows continue through the hardened functions.
-- The wrappers keep the deployed RPC signatures and serialize with the same
-- per-user/client-attempt advisory lock used by the underlying transactions.
-- Superseded by 20261226_068_restore_completion_rpc_boundaries.sql.

DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'complete_test_attempt'
  ) AND NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'complete_test_attempt_legacy'
  ) THEN
    ALTER FUNCTION public.complete_test_attempt(uuid, uuid, text, jsonb, integer, text, integer)
      RENAME TO complete_test_attempt_legacy;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'complete_synthetic_attempt_verified'
  ) AND NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'complete_synthetic_attempt_verified_legacy'
  ) THEN
    ALTER FUNCTION public.complete_synthetic_attempt_verified(text, jsonb)
      RENAME TO complete_synthetic_attempt_verified_legacy;
  END IF;
END;
$migration$;

REVOKE ALL ON FUNCTION public.complete_test_attempt_legacy(uuid, uuid, text, jsonb, integer, text, integer)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.complete_synthetic_attempt_verified_legacy(text, jsonb)
  FROM PUBLIC, anon, authenticated;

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
  v_reward record;
  v_stored_answers jsonb;
  v_answer_values jsonb;
  v_payload_hash text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'A valid client attempt id is required' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || v_client_id, 0));
  SELECT attempt_id, payload_hash INTO v_reward
  FROM public.attempt_rewards
  WHERE user_id = v_uid AND client_attempt_id = v_client_id
  FOR UPDATE;

  IF FOUND AND v_reward.attempt_id IS NOT NULL AND v_reward.payload_hash IS NULL THEN
    SELECT answers_json INTO v_stored_answers
    FROM public.attempts
    WHERE id = v_reward.attempt_id AND user_id = v_uid;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Legacy reward attempt not found' USING ERRCODE = 'P0002';
    END IF;
    v_answer_values := CASE
      WHEN jsonb_typeof(v_stored_answers -> 'answers') = 'object'
        THEN v_stored_answers -> 'answers'
      ELSE NULL
    END;
    v_payload_hash := md5(jsonb_build_object(
      'testId', p_test_id,
      'answers', CASE
        WHEN jsonb_typeof(p_answers_json -> 'answers') = 'object' THEN p_answers_json -> 'answers'
        ELSE '{}'::jsonb
      END
    )::text);
    IF v_answer_values IS NULL OR md5(jsonb_build_object(
      'testId', p_test_id, 'answers', v_answer_values
    )::text) IS DISTINCT FROM v_payload_hash THEN
      RAISE EXCEPTION 'Legacy client attempt payload cannot be verified' USING ERRCODE = '22023';
    END IF;
  END IF;

  RETURN public.complete_test_attempt_legacy(
    p_test_id, p_attempt_db_id, p_client_attempt_id, p_answers_json,
    p_earned_xp, p_attempt_kind, p_time_taken_sec
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.complete_test_attempt(uuid, uuid, text, jsonb, integer, text, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_test_attempt(uuid, uuid, text, jsonb, integer, text, integer)
  TO authenticated;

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
  v_reward record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'A valid client attempt id is required' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || v_client_id, 0));
  SELECT attempt_id, payload_hash INTO v_reward
  FROM public.attempt_rewards
  WHERE user_id = v_uid AND client_attempt_id = v_client_id
  FOR UPDATE;

  -- The old synthetic endpoint stored neither a source manifest nor a payload
  -- hash, so no changed-payload retry can be certified from that row.
  IF FOUND AND v_reward.attempt_id IS NULL AND v_reward.payload_hash IS NULL THEN
    RAISE EXCEPTION 'Legacy synthetic reward cannot be verified; use a new attempt id' USING ERRCODE = '22023';
  END IF;

  RETURN public.complete_synthetic_attempt_verified_legacy(p_client_attempt_id, p_attempt_json);
END;
$function$;

REVOKE ALL ON FUNCTION public.complete_synthetic_attempt_verified(text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_synthetic_attempt_verified(text, jsonb) TO authenticated;
