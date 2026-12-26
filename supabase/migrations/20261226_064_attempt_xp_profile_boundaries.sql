-- Close direct browser XP writers while preserving cosmetic profile sync,
-- verified attempt rewards, historical review, and own-user erasure.
-- Draft 061 remains untouched and unapplied.

-- The old generic increment was an attempt-independent XP path. Keep the
-- function in migration history for auditability, but remove every client
-- execution grant. Service-role database jobs retain their existing rights.
REVOKE ALL ON FUNCTION public.increment_profile_xp(integer) FROM PUBLIC, anon, authenticated;

-- A table-wide UPDATE grant lets an authenticated user set total_xp directly,
-- even though the daily cap trigger exists. Replace it with column privileges
-- for the only browser-managed profile fields. Security-definer attempt and
-- erasure functions run as the table owner and can still update XP atomically.
REVOKE UPDATE ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT UPDATE (full_name, avatar_id, selected_exam, whatsapp_number)
  ON TABLE public.profiles TO authenticated;

-- Profiles are normally created by the auth trigger. If a client creates its
-- own row, it may use the zero-XP default but cannot seed an arbitrary balance.
CREATE OR REPLACE FUNCTION public.guard_profile_xp_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.total_xp IS DISTINCT FROM 0 THEN
    RAISE EXCEPTION 'Profile XP can only be changed by an attempt or reward transaction' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_guard_profile_xp_insert ON public.profiles;
CREATE TRIGGER trg_guard_profile_xp_insert
BEFORE INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_xp_insert();

-- Exact historical review by the stable browser attempt id. This covers local
-- attempts which do not yet have a database UUID, without selecting whichever
-- completed attempt happens to be newest for the paper.
CREATE OR REPLACE FUNCTION public.get_attempt_solutions_for_client_attempt(p_client_attempt_id text)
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
  IF p_client_attempt_id IS NULL OR btrim(p_client_attempt_id) = '' THEN
    RAISE EXCEPTION 'Client attempt id required' USING ERRCODE = '22023';
  END IF;

  SELECT a.id INTO v_attempt_id
  FROM public.attempts AS a
  WHERE a.user_id = auth.uid()
    AND a.status = 'completed'
    AND (
      a.client_attempt_id = p_client_attempt_id
      OR (a.client_attempt_id IS NULL AND a.answers_json ->> 'clientId' = p_client_attempt_id)
    )
  ORDER BY a.completed_at DESC NULLS LAST, a.created_at DESC, a.id DESC
  LIMIT 1;

  IF v_attempt_id IS NULL THEN
    RAISE EXCEPTION 'Completed attempt not found' USING ERRCODE = 'P0002';
  END IF;
  RETURN public.get_attempt_solutions_for_attempt(v_attempt_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.get_attempt_solutions_for_client_attempt(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_solutions_for_client_attempt(text) TO authenticated;

-- Preserve the old RPC for legacy single-attempt review, but never silently
-- return a different attempt's solutions when several sittings exist.
CREATE OR REPLACE FUNCTION public.get_attempt_solutions(p_test_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_attempt_id uuid;
  v_attempt_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT count(*), max(a.id::text)::uuid INTO v_attempt_count, v_attempt_id
  FROM public.attempts AS a
  WHERE a.test_id = p_test_id
    AND a.user_id = auth.uid()
    AND a.status = 'completed';

  IF v_attempt_count = 0 THEN
    RAISE EXCEPTION 'Completed attempt not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_attempt_count > 1 THEN
    RAISE EXCEPTION 'Exact attempt id required for ambiguous review' USING ERRCODE = '22023';
  END IF;
  RETURN public.get_attempt_solutions_for_attempt(v_attempt_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.get_attempt_solutions(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_solutions(uuid) TO authenticated;

-- Atomic own-user erasure. The browser cannot delete auth.users itself; this
-- removes the reachable learning data and resets the profile without opening a
-- general XP write path. Reward rows are removed first so a deleted attempt id
-- can never be replayed to reconstruct a reward.
CREATE OR REPLACE FUNCTION public.delete_my_account_data()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text || ':account-delete', 0));
  DELETE FROM public.attempt_rewards WHERE user_id = v_uid;
  DELETE FROM public.first_attempts WHERE user_id = v_uid;
  DELETE FROM public.mistake_vault WHERE user_id = v_uid;
  DELETE FROM public.attempts WHERE user_id = v_uid;

  -- This is the existing server-write escape hatch used by entitlement and
  -- payment migrations. It is transaction-local and never client-supplied.
  PERFORM set_config('app.allow_profile_system_write', 'on', true);
  UPDATE public.profiles
  SET full_name = '',
      selected_exam = null,
      whatsapp_number = null,
      total_xp = 0,
      badges = '[]'::jsonb,
      avatar_id = 'avatar_1'
  WHERE id = v_uid;
  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.delete_my_account_data() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account_data() TO authenticated;
