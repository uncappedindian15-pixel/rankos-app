-- ============================================================================
-- WAVE 1 SAFETY MIGRATION  (additive + idempotent — NO destructive changes)
-- Prepared 2026-12-25. APPLIED to live Supabase (rankvolt) on 2026-12-25
-- after explicit owner approval of this exact SQL.
--
-- Contents:
--   1. attempts.client_attempt_id + backfill + UNIQUE(user_id, client_attempt_id)
--      -> attempt submission idempotency (duplicate submit/retry safe).
--   2. public.increment_profile_xp(p_delta) RPC
--      -> atomic XP increment (fixes client read-modify-write lost updates).
--         SECURITY INVOKER: RLS + the existing cap_profile_xp trigger and
--         guard_profiles_sensitive_columns trigger still apply as the caller.
--         total_xp is NOT a guarded sensitive column, so owner updates pass.
--   3. validate_promo_code: REVOKE anon EXECUTE (authenticated only).
--      The app is login-gated, so legitimate promo validation always has a
--      user JWT. This closes unauthenticated promo-code enumeration.
--   4. track_partner_click hardening: per-IP+code+minute throttle table so
--      the still-public click endpoint cannot be flooded. Legit clicks are
--      far below the cap (15/min/IP/code); excess returns false (no count).
--
-- Safety: no DROP, no column type changes, no policy removals. Every object
-- uses IF NOT EXISTS / CREATE OR REPLACE / idempotent GRANT-REVOKE, so the
-- file can be re-run safely. If the unique index creation fails (duplicate
-- client ids in history), the transaction rolls back and nothing changes.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Attempt idempotency
-- ----------------------------------------------------------------------------
ALTER TABLE public.attempts
  ADD COLUMN IF NOT EXISTS client_attempt_id TEXT;

-- Backfill from the client id already stored inside answers_json.
UPDATE public.attempts
SET client_attempt_id = answers_json ->> 'clientId'
WHERE client_attempt_id IS NULL
  AND answers_json ->> 'clientId' IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS attempts_user_client_attempt_uidx
  ON public.attempts (user_id, client_attempt_id);

-- ----------------------------------------------------------------------------
-- 2. Atomic XP increment RPC (authenticated, own row only via RLS + auth.uid())
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_profile_xp(p_delta INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_new INT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_delta IS NULL OR p_delta <= 0 THEN
    SELECT total_xp INTO v_new FROM public.profiles WHERE id = v_uid;
    RETURN v_new;
  END IF;

  -- Single atomic UPDATE: concurrent calls serialize on the row lock, so no
  -- increment can be lost. The existing trg_cap_profile_xp trigger still
  -- enforces the daily XP cap on the resulting NEW.total_xp.
  UPDATE public.profiles
  SET total_xp = total_xp + LEAST(p_delta, 10000)
  WHERE id = v_uid
  RETURNING total_xp INTO v_new;

  -- Profile row missing (not yet hydrated): report null so the client falls
  -- back to its previous behaviour instead of crashing.
  RETURN v_new;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_profile_xp(INTEGER) FROM PUBLIC;
-- Supabase default privileges also auto-grant EXECUTE to anon on new
-- functions; revoke it explicitly (verified live 2026-12-25).
REVOKE EXECUTE ON FUNCTION public.increment_profile_xp(INTEGER) FROM anon;
GRANT EXECUTE ON FUNCTION public.increment_profile_xp(INTEGER) TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. validate_promo_code: authenticated only (was anon+authenticated)
-- ----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.validate_promo_code(TEXT) FROM anon;
REVOKE EXECUTE ON FUNCTION public.validate_promo_code(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_promo_code(TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. track_partner_click throttle (endpoint stays public, flooding capped)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.partner_click_throttle (
  partner_code TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  bucket TIMESTAMPTZ NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (partner_code, ip_hash, bucket)
);

CREATE INDEX IF NOT EXISTS partner_click_throttle_bucket_idx
  ON public.partner_click_throttle (bucket);

-- No policies + no grants: only the SECURITY DEFINER function below (running
-- as table owner) may touch this table. Rows are per-code/IP/minute; prune
-- buckets older than a day periodically (manual or pg_cron) — growth is
-- bounded by distinct IPs x codes x minutes and stays tiny at current scale.
ALTER TABLE public.partner_click_throttle ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.partner_click_throttle FROM anon, authenticated, PUBLIC;

CREATE OR REPLACE FUNCTION public.track_partner_click(p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT := upper(trim(COALESCE(p_code, '')));
  v_ip TEXT;
  v_hash TEXT;
  v_bucket TIMESTAMPTZ := date_trunc('minute', now());
  v_hits INT := 0;
  v_rows INT := 0;
BEGIN
  IF v_code = '' OR char_length(v_code) > 24 THEN
    RETURN false;
  END IF;

  -- Best-effort caller IP from PostgREST request headers; hashed before storing.
  v_ip := COALESCE(
    NULLIF(split_part(COALESCE(current_setting('request.headers', true)::jsonb ->> 'x-forwarded-for', ''), ',', 1), ''),
    'unknown'
  );
  v_hash := md5(v_ip);

  INSERT INTO public.partner_click_throttle (partner_code, ip_hash, bucket, hits)
  VALUES (v_code, v_hash, v_bucket, 1)
  ON CONFLICT (partner_code, ip_hash, bucket)
  DO UPDATE SET hits = public.partner_click_throttle.hits + 1
  RETURNING hits INTO v_hits;

  -- Flood cap: silently drop excess clicks (still a no-op for real users,
  -- who generate at most a handful of clicks per minute).
  IF v_hits > 15 THEN
    RETURN false;
  END IF;

  PERFORM set_config('app.allow_partner_system_write', 'on', true);

  UPDATE public.partners
  SET total_clicks = total_clicks + 1,
      updated_at = now()
  WHERE partner_code = v_code
    AND is_active = true;

  GET DIAGNOSTICS v_rows = ROW_COUNT;
  RETURN v_rows > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.track_partner_click(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_partner_click(TEXT) TO anon, authenticated;
-- ============================================================================
