-- ============================================================================
-- 2026-12-26 — Owner: full partner detail + payout workspace
--
-- Why
--   The owner could only see a one-line summary per partner. To actually pay a
--   creator he needs the complete picture in one place: contact + channel, UPI,
--   rate card, lifetime / month-to-date money, every pending commission line,
--   the full Pass-sales ledger and the payout history with UTRs.
--
-- What this adds
--   public.admin_get_partner_detail(p_partner_id UUID) — owner-only, read-only
--   payload for the Admin Studio partner drawer. Payouts still run through the
--   existing atomic public.admin_settle_partner_payout() RPC.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_get_partner_detail(p_partner_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_partner RECORD;
  v_profile RECORD;
  v_today DATE := (now() AT TIME ZONE 'utc')::date;
  v_month_start TIMESTAMPTZ := date_trunc('month', now());

  v_opens_total INT := 0;
  v_unique_visitors INT := 0;
  v_clicks_today INT := 0;
  v_clicks_7d INT := 0;
  v_clicks_30d INT := 0;

  v_signups INT := 0;
  v_signups_7d INT := 0;
  v_signups_30d INT := 0;

  v_total_sales INT := 0;
  v_sales_99 INT := 0;
  v_sales_249 INT := 0;
  v_sales_7d INT := 0;
  v_sales_30d INT := 0;
  v_sales_month INT := 0;
  v_buyers INT := 0;
  v_pending_amount INT := 0;
  v_pending_count INT := 0;
  v_paid_out INT := 0;
  v_total_earned INT := 0;
  v_gross_revenue INT := 0;
  v_earned_99 INT := 0;
  v_earned_249 INT := 0;
  v_earned_month INT := 0;
  v_pending_month INT := 0;

  v_conversions JSONB := '[]'::jsonb;
  v_payouts JSONB := '[]'::jsonb;
  v_recent_signups JSONB := '[]'::jsonb;
  v_tier TEXT := 'base';
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Owner admin privilege required.';
  END IF;

  SELECT * INTO v_partner
  FROM public.partners
  WHERE id = p_partner_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Partner not found.';
  END IF;

  SELECT id, email, full_name, role, created_at, selected_exam, whatsapp_number
  INTO v_profile
  FROM public.profiles
  WHERE id = v_partner.user_id;

  -- ---- Link opens -------------------------------------------------------
  SELECT COALESCE(SUM(hits), 0)::INT,
         COUNT(DISTINCT visitor_hash)::INT,
         COALESCE(SUM(hits) FILTER (WHERE opened_on = v_today), 0)::INT,
         COALESCE(SUM(hits) FILTER (WHERE opened_on >= v_today - 6), 0)::INT,
         COALESCE(SUM(hits) FILTER (WHERE opened_on >= v_today - 29), 0)::INT
  INTO v_opens_total, v_unique_visitors, v_clicks_today, v_clicks_7d, v_clicks_30d
  FROM public.partner_link_opens
  WHERE partner_id = v_partner.id;

  -- ---- Attributed signups ---------------------------------------------
  SELECT COUNT(*)::INT,
         COUNT(*) FILTER (WHERE created_at >= now() - interval '7 days')::INT,
         COUNT(*) FILTER (WHERE created_at >= now() - interval '30 days')::INT
  INTO v_signups, v_signups_7d, v_signups_30d
  FROM public.profiles
  WHERE referred_by_code = v_partner.partner_code;

  -- ---- Commission + revenue -------------------------------------------
  SELECT COUNT(*)::INT,
         COUNT(*) FILTER (WHERE plan_type = '3m_99')::INT,
         COUNT(*) FILTER (WHERE plan_type = '1y_249')::INT,
         COUNT(*) FILTER (WHERE created_at >= now() - interval '7 days')::INT,
         COUNT(*) FILTER (WHERE created_at >= now() - interval '30 days')::INT,
         COUNT(*) FILTER (WHERE created_at >= v_month_start)::INT,
         COUNT(DISTINCT buyer_user_id)::INT,
         COALESCE(SUM(commission_amount) FILTER (WHERE payout_status = 'pending'), 0)::INT,
         COUNT(*) FILTER (WHERE payout_status = 'pending')::INT,
         COALESCE(SUM(commission_amount) FILTER (WHERE payout_status = 'paid'), 0)::INT,
         COALESCE(SUM(commission_amount), 0)::INT,
         COALESCE(SUM(final_price_paid), 0)::INT,
         COALESCE(SUM(commission_amount) FILTER (WHERE plan_type = '3m_99'), 0)::INT,
         COALESCE(SUM(commission_amount) FILTER (WHERE plan_type = '1y_249'), 0)::INT,
         COALESCE(SUM(commission_amount) FILTER (WHERE created_at >= v_month_start), 0)::INT,
         COALESCE(SUM(commission_amount) FILTER (WHERE payout_status = 'pending' AND created_at >= v_month_start), 0)::INT
  INTO v_total_sales, v_sales_99, v_sales_249, v_sales_7d, v_sales_30d, v_sales_month,
       v_buyers, v_pending_amount, v_pending_count, v_paid_out, v_total_earned,
       v_gross_revenue, v_earned_99, v_earned_249, v_earned_month, v_pending_month
  FROM public.partner_conversions
  WHERE partner_id = v_partner.id;

  v_tier := CASE
    WHEN v_total_sales > 100 THEN 'elite'
    WHEN v_total_sales >= 26 THEN 'pro'
    ELSE 'base'
  END;

  -- ---- Full ledger (newest first, capped for payload size) ------------
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', pc.id,
      'masked_buyer_email', pc.masked_buyer_email,
      'plan_type', pc.plan_type,
      'original_price', pc.original_price,
      'final_price_paid', pc.final_price_paid,
      'commission_amount', pc.commission_amount,
      'tier_applied', pc.tier_applied,
      'payout_status', pc.payout_status,
      'payout_id', pc.payout_id,
      'created_at', pc.created_at
    )
    ORDER BY pc.created_at DESC
  ), '[]'::jsonb)
  INTO v_conversions
  FROM (
    SELECT *
    FROM public.partner_conversions
    WHERE partner_id = v_partner.id
    ORDER BY created_at DESC
    LIMIT 500
  ) pc;

  -- ---- Payout history --------------------------------------------------
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', pp.id,
      'amount', pp.amount,
      'upi_id', pp.upi_id,
      'utr_number', pp.utr_number,
      'admin_note', pp.admin_note,
      'paid_at', pp.paid_at
    )
    ORDER BY pp.paid_at DESC
  ), '[]'::jsonb)
  INTO v_payouts
  FROM public.partner_payouts pp
  WHERE pp.partner_id = v_partner.id;

  -- ---- Latest attributed signups (masked) -----------------------------
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'masked_name', COALESCE(NULLIF(split_part(trim(COALESCE(pr.full_name, '')), ' ', 1), ''), 'Aspirant'),
      'masked_email', public.mask_email(pr.email),
      'created_at', pr.created_at
    )
    ORDER BY pr.created_at DESC
  ), '[]'::jsonb)
  INTO v_recent_signups
  FROM (
    SELECT full_name, email, created_at
    FROM public.profiles
    WHERE referred_by_code = v_partner.partner_code
    ORDER BY created_at DESC
    LIMIT 8
  ) pr;

  RETURN jsonb_build_object(
    'partner', jsonb_build_object(
      'id', v_partner.id,
      'user_id', v_partner.user_id,
      'partner_name', v_partner.partner_name,
      'partner_code', v_partner.partner_code,
      'channel_link', v_partner.channel_link,
      'upi_id', v_partner.upi_id,
      'discount_99', v_partner.discount_99,
      'discount_249', v_partner.discount_249,
      'total_clicks', GREATEST(COALESCE(v_partner.total_clicks, 0), v_opens_total),
      'unique_visitors', v_unique_visitors,
      'is_active', v_partner.is_active,
      'created_at', v_partner.created_at,
      'updated_at', v_partner.updated_at,
      'user_email', v_profile.email,
      'user_name', v_profile.full_name,
      'user_whatsapp', v_profile.whatsapp_number,
      'access_role', v_profile.role,
      'joined_at', v_profile.created_at
    ),
    'stats', jsonb_build_object(
      'total_clicks', GREATEST(COALESCE(v_partner.total_clicks, 0), v_opens_total),
      'unique_visitors', v_unique_visitors,
      'clicks_today', v_clicks_today,
      'clicks_7d', v_clicks_7d,
      'clicks_30d', v_clicks_30d,
      'total_signups', v_signups,
      'signups_7d', v_signups_7d,
      'signups_30d', v_signups_30d,
      'total_sales', v_total_sales,
      'sales_99', v_sales_99,
      'sales_249', v_sales_249,
      'sales_7d', v_sales_7d,
      'sales_30d', v_sales_30d,
      'sales_this_month', v_sales_month,
      'buyers', v_buyers,
      'pending_payout', v_pending_amount,
      'pending_count', v_pending_count,
      'pending_this_month', v_pending_month,
      'total_paid_out', v_paid_out,
      'total_earned', v_total_earned,
      'earned_99', v_earned_99,
      'earned_249', v_earned_249,
      'earned_this_month', v_earned_month,
      'gross_revenue', v_gross_revenue,
      'current_tier', v_tier
    ),
    'pending', jsonb_build_object(
      'count', v_pending_count,
      'amount', v_pending_amount,
      'this_month', v_pending_month
    ),
    'conversions', v_conversions,
    'payouts', v_payouts,
    'recent_signups', v_recent_signups
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_partner_detail(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_get_partner_detail(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_get_partner_detail(UUID) TO authenticated;
