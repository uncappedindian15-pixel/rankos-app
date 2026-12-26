-- ============================================================================
-- 2026-12-26 — Partner Studio is invite-only (owner grant + matching login)
--
-- Why
--   The studio door was gated on the saved profile role, so anyone whose cached
--   role said "partner" (or who opened /partner) could still reach a studio they
--   were never approved for. The owner wants: Admin Studio → Partners se set
--   hone ke baad hi, aur sirf usi fixed email se login karne par dikhe.
--
-- What this changes (get_my_partner_status v4)
--   1. No partners row for the signed-in uid      -> is_partner false / not_partner
--   2. Signed-in email != the partner profile email -> is_partner false / email_mismatch
--   3. partners.is_active = false (owner paused)  -> is_partner false / paused
--   4. Otherwise                                  -> is_partner true (unchanged shape)
--   Role self-heal now only runs for an active, email-matching partner and never
--   touches the owner's admin role.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_my_partner_status()
RETURNS JSONB
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_login_email TEXT;
  v_role TEXT;
  v_profile_email TEXT;
  v_partner RECORD;
  v_signups INT := 0;
  v_sales INT := 0;
  v_pending INT := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('is_partner', false, 'reason', 'unauthenticated');
  END IF;

  v_login_email := lower(trim(COALESCE(
    auth.jwt() ->> 'email',
    auth.jwt() -> 'user_metadata' ->> 'email',
    ''
  )));

  SELECT role, lower(trim(COALESCE(email, '')))
  INTO v_role, v_profile_email
  FROM public.profiles
  WHERE id = v_uid;

  SELECT id, user_id, partner_name, partner_code, channel_link, upi_id,
         discount_99, discount_249, total_clicks, is_active, created_at
  INTO v_partner
  FROM public.partners
  WHERE user_id = v_uid
  ORDER BY is_active DESC, created_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'is_partner', false,
      'reason', 'not_partner',
      'role', COALESCE(v_role, 'student')
    );
  END IF;

  -- The partner row belongs to exactly one login identity. A different email
  -- signing in (shared device, stale cache) never inherits the studio.
  IF v_login_email <> '' AND v_profile_email <> '' AND v_login_email <> v_profile_email THEN
    RETURN jsonb_build_object(
      'is_partner', false,
      'reason', 'email_mismatch',
      'role', COALESCE(v_role, 'student'),
      'partner_code', v_partner.partner_code
    );
  END IF;

  -- Owner paused the partner in Admin Studio: no studio until re-activated.
  IF v_partner.is_active IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'is_partner', false,
      'reason', 'paused',
      'role', COALESCE(v_role, 'student'),
      'partner_code', v_partner.partner_code,
      'is_active', false
    );
  END IF;

  -- Access self-heal: an active, matching partner row is the source of truth.
  -- The owner's admin role is never rewritten.
  IF NOT public.is_admin() AND COALESCE(v_role, 'student') NOT IN ('partner', 'admin') THEN
    PERFORM set_config('app.allow_profile_system_write', 'on', true);
    UPDATE public.profiles
    SET role = 'partner',
        updated_at = now()
    WHERE id = v_uid
      AND role = 'student';
    v_role := 'partner';
  END IF;

  SELECT COUNT(*)::INT
  INTO v_signups
  FROM public.profiles
  WHERE referred_by_code = v_partner.partner_code;

  SELECT COUNT(*)::INT,
         COALESCE(SUM(commission_amount) FILTER (WHERE payout_status = 'pending'), 0)::INT
  INTO v_sales, v_pending
  FROM public.partner_conversions
  WHERE partner_id = v_partner.id;

  RETURN jsonb_build_object(
    'is_partner', true,
    'reason', 'ok',
    'role', CASE WHEN public.is_admin() OR v_role = 'admin' THEN 'admin' ELSE 'partner' END,
    'partner_id', v_partner.id,
    'partner_name', v_partner.partner_name,
    'partner_code', v_partner.partner_code,
    'channel_link', v_partner.channel_link,
    'upi_id', v_partner.upi_id,
    'discount_99', v_partner.discount_99,
    'discount_249', v_partner.discount_249,
    'is_active', true,
    'created_at', v_partner.created_at,
    'stats', jsonb_build_object(
      'clicks', COALESCE(v_partner.total_clicks, 0),
      'signups', v_signups,
      'sales', v_sales,
      'pending_payout', v_pending
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_partner_status() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_partner_status() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_my_partner_status() TO authenticated;
