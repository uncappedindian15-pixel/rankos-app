-- ============================================================================
-- WAVE 2 PERFORMANCE MIGRATION  (additive + idempotent — NO destructive changes)
-- Prepared 2026-12-25. APPLIED to live Supabase (rankvolt) on 2026-12-25
-- after explicit owner approval of this exact SQL.
--
-- Contents:
--   1. Four CREATE INDEX IF NOT EXISTS matching the hot read paths verified
--      with EXPLAIN against the live DB (2026-12-25):
--        attempts(user_id, status, completed_at DESC, id DESC)
--          -> fetchUserProfile history query (was: user_id index + Sort)
--        mistake_vault(user_id, created_at DESC, question_key DESC)
--          -> fetchUserProfile vault query (was: bitmap scan + Sort)
--        flashcard_decks(exam_id, is_published, created_at, id)
--          -> fetchDecks list (was: unique-index scan + filter + Sort)
--        subscriptions(user_id, created_at DESC, id DESC)
--          -> fetchMySubscription (was: seq scan + Sort)
--   2. public.get_admin_user_stats() RPC — server-side replacement for the
--      admin students screen's client-side aggregation over profiles +
--      attempts. SECURITY DEFINER with an is_admin() guard (same pattern as
--      the growth-system admin RPCs); authenticated EXECUTE only, anon
--      revoked explicitly (Supabase default privileges auto-grant anon
--      EXECUTE on new functions — see the Wave 1 migration note).
--
-- Safety: indexes only + one new function. No table/column/policy changes.
-- Re-running is a no-op. The client keeps a fallback to the previous
-- aggregation path, so this file is safe to apply before or after deploy.
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_attempts_user_status_completed
  ON public.attempts (user_id, status, completed_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_mistake_vault_user_created
  ON public.mistake_vault (user_id, created_at DESC, question_key DESC);

CREATE INDEX IF NOT EXISTS idx_flashcard_decks_exam_published_created
  ON public.flashcard_decks (exam_id, is_published, created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_created
  ON public.subscriptions (user_id, created_at DESC, id DESC);

CREATE OR REPLACE FUNCTION public.get_admin_user_stats()
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  avatar_id text,
  selected_exam text,
  total_xp integer,
  pro_expires_at timestamptz,
  referral_code text,
  referred_by_code text,
  role text,
  free_referral_days_earned integer,
  created_at timestamptz,
  updated_at timestamptz,
  tests_completed bigint,
  total_solved bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.email,
    p.full_name,
    p.avatar_id,
    p.selected_exam,
    p.total_xp,
    p.pro_expires_at,
    p.referral_code,
    p.referred_by_code,
    p.role,
    p.free_referral_days_earned,
    p.created_at,
    p.updated_at,
    COALESCE(a.tests_completed, 0)::bigint,
    COALESCE(a.total_solved, 0)::bigint
  FROM public.profiles p
  LEFT JOIN (
    SELECT
      at.user_id AS user_id,
      count(*) FILTER (WHERE at.status = 'completed') AS tests_completed,
      COALESCE(sum(at.correct_count + at.wrong_count) FILTER (WHERE at.status = 'completed'), 0) AS total_solved
    FROM public.attempts at
    GROUP BY at.user_id
  ) a ON a.user_id = p.id
  ORDER BY p.created_at ASC, p.id ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_user_stats() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_admin_user_stats() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_admin_user_stats() TO authenticated;
