-- ============================================================================
-- 2026-12-26 — Creator Partner Studio upgrade
--
-- Problem this fixes
--   1. Admin Studio could save a partner (public.partners row) while the
--      signed-in partner's client stayed on role='student' (stale cached
--      profile / failed profile hydration), so the "Partner Studio" entry never
--      appeared. Partner access is now resolved from server truth and the
--      profile role is self-healed.
--   2. The partner dashboard could only show a lifetime click counter. Partners
--      must see how many people opened their link, how many signed up, how many
--      bought a Pass, which Pass they bought, and exactly how much money they
--      made (pending / paid / lifetime).
--
-- Changes
--   1. public.partner_link_opens — deduped daily link-open telemetry (hashed
--      visitor, no PII) used for totals, unique visitors and a 14-day trend.
--   2. public.track_partner_click — records an open row, ignores the partner's
--      own clicks, keeps the existing per-IP minute throttle and BOOLEAN return
--      contract (old clients keep working).
--   3. public.get_my_partner_status() — server-truth partner access probe.
--      Self-heals profiles.role -> 'partner' when a partners row already exists.
--   4. public.get_partner_dashboard() v2 — funnel + money + 14-day activity,
--      backward compatible (all previous keys are still returned).
--   5. public.admin_list_partners_summary() v2 — adds unique visitors, revenue
--      and the profile role so the owner can see who actually has access.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. partner_link_opens (daily, visitor-deduped link open telemetry)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.partner_link_opens (
  partner_id UUID NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
  partner_code TEXT NOT NULL,
  -- md5(ip | user-agent): one row per visitor per day, no raw IP stored.
  visitor_hash TEXT NOT NULL,
  opened_on DATE NOT NULL DEFAULT ((now() AT TIME ZONE 'utc')::date),
  hits INTEGER NOT NULL DEFAULT 1 CHECK (hits > 0),
  first_opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (partner_code, visitor_hash, opened_on)
);

CREATE INDEX IF NOT EXISTS partner_link_opens_partner_day_idx
  ON public.partner_link_opens (partner_id, opened_on DESC);

-- No policies + no grants: only the SECURITY DEFINER RPC writes here and only
-- get_partner_dashboard() reads it (as the table owner).
ALTER TABLE public.partner_link_opens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.partner_link_opens FROM anon, authenticated, PUBLIC;

COMMENT ON TABLE public.partner_link_opens IS
  'Hashed, visitor-deduped per-day partner link opens. Prune rows older than ~180 days when needed.';

-- ----------------------------------------------------------------------------
-- 2. track_partner_click v3 (keeps BOOLEAN contract, adds open telemetry)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.track_partner_click(p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT := upper(trim(COALESCE(p_code, '')));
  v_ip TEXT;
  v_ua TEXT;
  v_hash TEXT;
  v_bucket TIMESTAMPTZ := date_trunc('minute', now());
  v_hits INT := 0;
  v_partner public.partners%ROWTYPE;
  v_headers JSONB;
BEGIN
  IF v_code = '' OR char_length(v_code) > 24 THEN
    RETURN false;
  END IF;

  SELECT * INTO v_partner
  FROM public.partners
  WHERE partner_code = v_code
    AND is_active = true;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- A partner opening their own link must never inflate their numbers.
  IF auth.uid() IS NOT NULL AND v_partner.user_id = auth.uid() THEN
    RETURN false;
  END IF;

  v_headers := COALESCE(NULLIF(current_setting('request.headers', true), ''), '{}')::jsonb;
  v_ip := COALESCE(NULLIF(split_part(COALESCE(v_headers ->> 'x-forwarded-for', ''), ',', 1), ''), 'unknown');
  v_ua := COALESCE(NULLIF(v_headers ->> 'user-agent', ''), 'unknown');
  v_hash := md5(v_ip || '|' || v_ua);

  INSERT INTO public.partner_click_throttle (partner_code, ip_hash, bucket, hits)
  VALUES (v_code, md5(v_ip), v_bucket, 1)
  ON CONFLICT (partner_code, ip_hash, bucket)
  DO UPDATE SET hits = public.partner_click_throttle.hits + 1
  RETURNING hits INTO v_hits;

  -- Flood cap: silently drop excess clicks (real users never hit this).
  IF v_hits > 15 THEN
    RETURN false;
  END IF;

  PERFORM set_config('app.allow_partner_system_write', 'on', true);

  UPDATE public.partners
  SET total_clicks = total_clicks + 1,
      updated_at = now()
  WHERE id = v_partner.id;

  INSERT INTO public.partner_link_opens (partner_id, partner_code, visitor_hash, opened_on)
  VALUES (v_partner.id, v_code, v_hash, (now() AT TIME ZONE 'utc')::date)
  ON CONFLICT (partner_code, visitor_hash, opened_on)
  DO UPDATE SET hits = public.partner_link_opens.hits + 1,
                last_opened_at = now();

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.track_partner_click(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_partner_click(TEXT) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. get_my_partner_status() — server-truth partner access probe
--    Returns is_partner=false for students (never an error), and heals a
--    profiles.role that was left behind when the admin saved the partner row.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_partner_status()
RETURNS JSONB
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role TEXT;
  v_partner RECORD;
  v_signups INT := 0;
  v_sales INT := 0;
  v_pending INT := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('is_partner', false, 'reason', 'unauthenticated');
  END IF;

  SELECT role INTO v_role
  FROM public.profiles
  WHERE id = v_uid;

  SELECT id, user_id, partner_name, partner_code, channel_link, upi_id,
         discount_99, discount_249, total_clicks, is_active, created_at
  INTO v_partner
  FROM public.partners
  WHERE user_id = v_uid
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'is_partner', false,
      'reason', 'not_partner',
      'role', COALESCE(v_role, 'student')
    );
  END IF;

  -- Access self-heal: the partners row is the source of truth. If an admin
  -- created it but the profile role stayed 'student', fix it here so the very
  -- next screen load shows Partner Studio without a re-login.
  IF COALESCE(v_role, 'student') NOT IN ('partner', 'admin') THEN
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
    'role', CASE WHEN v_role = 'admin' THEN 'admin' ELSE 'partner' END,
    'partner_id', v_partner.id,
    'partner_name', v_partner.partner_name,
    'partner_code', v_partner.partner_code,
    'channel_link', v_partner.channel_link,
    'upi_id', v_partner.upi_id,
    'discount_99', v_partner.discount_99,
    'discount_249', v_partner.discount_249,
    'is_active', v_partner.is_active,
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
GRANT EXECUTE ON FUNCTION public.get_my_partner_status() TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. get_partner_dashboard() v2 — funnel, money, 14-day activity
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_partner_dashboard()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_partner RECORD;
  v_today DATE := (now() AT TIME ZONE 'utc')::date;
  v_window_start TIMESTAMPTZ := (((now() AT TIME ZONE 'utc')::date - 13)::timestamp AT TIME ZONE 'utc');

  v_opens_total INT := 0;
  v_unique_visitors INT := 0;
  v_clicks_today INT := 0;
  v_clicks_7d INT := 0;
  v_clicks_30d INT := 0;
  v_total_clicks INT := 0;

  v_signups INT := 0;
  v_signups_7d INT := 0;
  v_signups_30d INT := 0;

  v_conversions JSONB := '[]'::jsonb;
  v_payouts JSONB := '[]'::jsonb;
  v_daily JSONB := '[]'::jsonb;
  v_recent_signups JSONB := '[]'::jsonb;

  v_total_sales INT := 0;
  v_sales_99 INT := 0;
  v_sales_249 INT := 0;
  v_sales_7d INT := 0;
  v_sales_30d INT := 0;
  v_buyers INT := 0;
  v_pending_payout INT := 0;
  v_paid_out INT := 0;
  v_total_earned INT := 0;
  v_gross_revenue INT := 0;
  v_earned_99 INT := 0;
  v_earned_249 INT := 0;
  v_tier TEXT := 'base';
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'unauthenticated');
  END IF;

  SELECT *
  INTO v_partner
  FROM public.partners
  WHERE user_id = v_uid
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'not_partner');
  END IF;

  -- ---- Link opens -------------------------------------------------------
  SELECT COALESCE(SUM(hits), 0)::INT,
         COUNT(DISTINCT visitor_hash)::INT,
         COALESCE(SUM(hits) FILTER (WHERE opened_on = v_today), 0)::INT,
         COALESCE(SUM(hits) FILTER (WHERE opened_on >= v_today - 6), 0)::INT,
         COALESCE(SUM(hits) FILTER (WHERE opened_on >= v_today - 29), 0)::INT
  INTO v_opens_total, v_unique_visitors, v_clicks_today, v_clicks_7d, v_clicks_30d
  FROM public.partner_link_opens
  WHERE partner_id = v_partner.id;

  v_total_clicks := GREATEST(COALESCE(v_partner.total_clicks, 0), v_opens_total);

  -- ---- Signups attributed to this code --------------------------------
  SELECT COUNT(*)::INT,
         COUNT(*) FILTER (WHERE created_at >= now() - interval '7 days')::INT,
         COUNT(*) FILTER (WHERE created_at >= now() - interval '30 days')::INT
  INTO v_signups, v_signups_7d, v_signups_30d
  FROM public.profiles
  WHERE referred_by_code = v_partner.partner_code;

  -- ---- Pass sales + money ---------------------------------------------
  SELECT
    COALESCE(jsonb_agg(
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
    ), '[]'::jsonb),
    COUNT(*)::INT,
    COUNT(*) FILTER (WHERE pc.plan_type = '3m_99')::INT,
    COUNT(*) FILTER (WHERE pc.plan_type = '1y_249')::INT,
    COUNT(*) FILTER (WHERE pc.created_at >= now() - interval '7 days')::INT,
    COUNT(*) FILTER (WHERE pc.created_at >= now() - interval '30 days')::INT,
    COUNT(DISTINCT pc.buyer_user_id)::INT,
    COALESCE(SUM(pc.commission_amount) FILTER (WHERE pc.payout_status = 'pending'), 0)::INT,
    COALESCE(SUM(pc.commission_amount) FILTER (WHERE pc.payout_status = 'paid'), 0)::INT,
    COALESCE(SUM(pc.commission_amount), 0)::INT,
    COALESCE(SUM(pc.final_price_paid), 0)::INT,
    COALESCE(SUM(pc.commission_amount) FILTER (WHERE pc.plan_type = '3m_99'), 0)::INT,
    COALESCE(SUM(pc.commission_amount) FILTER (WHERE pc.plan_type = '1y_249'), 0)::INT
  INTO v_conversions, v_total_sales, v_sales_99, v_sales_249, v_sales_7d, v_sales_30d,
       v_buyers, v_pending_payout, v_paid_out, v_total_earned, v_gross_revenue,
       v_earned_99, v_earned_249
  FROM public.partner_conversions pc
  WHERE pc.partner_id = v_partner.id;

  v_tier := CASE
    WHEN v_total_sales > 100 THEN 'elite'
    WHEN v_total_sales >= 26 THEN 'pro'
    ELSE 'base'
  END;

  -- ---- Payouts ---------------------------------------------------------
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

  -- ---- 14-day activity (opens / signups / sales) ----------------------
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'day', to_char(d.day, 'YYYY-MM-DD'),
      'opens', COALESCE(o.opens, 0),
      'signups', COALESCE(s.signups, 0),
      'sales', COALESCE(c.sales, 0)
    )
    ORDER BY d.day
  ), '[]'::jsonb)
  INTO v_daily
  FROM (
    SELECT generate_series(v_window_start::date, v_today, interval '1 day')::date AS day
  ) d
  LEFT JOIN (
    SELECT opened_on, SUM(hits)::INT AS opens
    FROM public.partner_link_opens
    WHERE partner_id = v_partner.id
      AND opened_on >= v_window_start::date
    GROUP BY opened_on
  ) o ON o.opened_on = d.day
  LEFT JOIN (
    SELECT created_at::date AS day, COUNT(*)::INT AS signups
    FROM public.profiles
    WHERE referred_by_code = v_partner.partner_code
      AND created_at >= v_window_start
    GROUP BY 1
  ) s ON s.day = d.day
  LEFT JOIN (
    SELECT created_at::date AS day, COUNT(*)::INT AS sales
    FROM public.partner_conversions
    WHERE partner_id = v_partner.id
      AND created_at >= v_window_start
    GROUP BY 1
  ) c ON c.day = d.day;

  -- ---- Most recent attributed signups (masked) ------------------------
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
      'partner_name', v_partner.partner_name,
      'partner_code', v_partner.partner_code,
      'channel_link', v_partner.channel_link,
      'upi_id', v_partner.upi_id,
      'discount_99', v_partner.discount_99,
      'discount_249', v_partner.discount_249,
      'total_clicks', v_total_clicks,
      'unique_visitors', v_unique_visitors,
      'is_active', v_partner.is_active,
      'created_at', v_partner.created_at
    ),
    'stats', jsonb_build_object(
      'total_clicks', v_total_clicks,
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
      'buyers', v_buyers,
      'pending_payout', v_pending_payout,
      'total_paid_out', v_paid_out,
      'total_earned', v_total_earned,
      'gross_revenue', v_gross_revenue,
      'earned_99', v_earned_99,
      'earned_249', v_earned_249,
      'current_tier', v_tier
    ),
    'conversions', v_conversions,
    'payouts', v_payouts,
    'daily', v_daily,
    'recent_signups', v_recent_signups
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_partner_dashboard() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_partner_dashboard() TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. admin_list_partners_summary() v2 — adds unique visits, revenue, access role
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_list_partners_summary()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_partners JSONB := '[]'::jsonb;
  v_payouts JSONB := '[]'::jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Owner admin privilege required.';
  END IF;

  SELECT COALESCE(jsonb_agg(row_obj ORDER BY (row_obj ->> 'pending_payout')::INT DESC, (row_obj ->> 'created_at') DESC), '[]'::jsonb)
  INTO v_partners
  FROM (
    SELECT jsonb_build_object(
      'id', pt.id,
      'user_id', pt.user_id,
      'user_email', pr.email,
      'user_name', pr.full_name,
      'access_role', pr.role,
      'partner_name', pt.partner_name,
      'partner_code', pt.partner_code,
      'channel_link', pt.channel_link,
      'upi_id', pt.upi_id,
      'discount_99', pt.discount_99,
      'discount_249', pt.discount_249,
      'total_clicks', pt.total_clicks,
      'unique_visitors', COALESCE(opens.unique_visitors, 0),
      'is_active', pt.is_active,
      'created_at', pt.created_at,
      'total_signups', (SELECT COUNT(*)::INT FROM public.profiles u WHERE u.referred_by_code = pt.partner_code),
      'total_conversions', COALESCE(conv.total_sales, 0),
      'sales_99', COALESCE(conv.sales_99, 0),
      'sales_249', COALESCE(conv.sales_249, 0),
      'pending_payout', COALESCE(conv.pending_payout, 0),
      'pending_count', COALESCE(conv.pending_count, 0),
      'paid_out_total', COALESCE(conv.paid_out_total, 0),
      'gross_revenue', COALESCE(conv.gross_revenue, 0),
      'total_earned', COALESCE(conv.total_earned, 0),
      'current_tier', CASE
        WHEN COALESCE(conv.total_sales, 0) > 100 THEN 'elite'
        WHEN COALESCE(conv.total_sales, 0) >= 26 THEN 'pro'
        ELSE 'base'
      END
    ) AS row_obj
    FROM public.partners pt
    JOIN public.profiles pr ON pr.id = pt.user_id
    LEFT JOIN (
      SELECT partner_id,
             COUNT(*)::INT AS total_sales,
             COUNT(*) FILTER (WHERE plan_type = '3m_99')::INT AS sales_99,
             COUNT(*) FILTER (WHERE plan_type = '1y_249')::INT AS sales_249,
             COALESCE(SUM(commission_amount) FILTER (WHERE payout_status = 'pending'), 0)::INT AS pending_payout,
             COUNT(*) FILTER (WHERE payout_status = 'pending')::INT AS pending_count,
             COALESCE(SUM(commission_amount) FILTER (WHERE payout_status = 'paid'), 0)::INT AS paid_out_total,
             COALESCE(SUM(final_price_paid), 0)::INT AS gross_revenue,
             COALESCE(SUM(commission_amount), 0)::INT AS total_earned
      FROM public.partner_conversions
      GROUP BY partner_id
    ) conv ON conv.partner_id = pt.id
    LEFT JOIN (
      SELECT partner_id, COUNT(DISTINCT visitor_hash)::INT AS unique_visitors
      FROM public.partner_link_opens
      GROUP BY partner_id
    ) opens ON opens.partner_id = pt.id
  ) sub;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', pp.id,
      'partner_id', pp.partner_id,
      'partner_name', pt.partner_name,
      'partner_code', pt.partner_code,
      'amount', pp.amount,
      'upi_id', pp.upi_id,
      'utr_number', pp.utr_number,
      'admin_note', pp.admin_note,
      'paid_at', pp.paid_at
    )
    ORDER BY pp.paid_at DESC
  ), '[]'::jsonb)
  INTO v_payouts
  FROM (
    SELECT * FROM public.partner_payouts ORDER BY paid_at DESC LIMIT 50
  ) pp
  JOIN public.partners pt ON pt.id = pp.partner_id;

  RETURN jsonb_build_object('partners', v_partners, 'recent_payouts', v_payouts);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_partners_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_partners_summary() TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. Keep admin_upsert_partner honest: refresh role + return access state
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_upsert_partner(
  p_user_id UUID,
  p_partner_name TEXT,
  p_partner_code TEXT,
  p_channel_link TEXT DEFAULT '',
  p_discount_99 INT DEFAULT 10,
  p_discount_249 INT DEFAULT 20,
  p_is_active BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT := upper(trim(COALESCE(p_partner_code, '')));
  v_name TEXT := trim(COALESCE(p_partner_name, ''));
  v_link TEXT := trim(COALESCE(p_channel_link, ''));
  v_d99 INT := GREATEST(0, LEAST(50, COALESCE(p_discount_99, 10)));
  v_d249 INT := GREATEST(0, LEAST(100, COALESCE(p_discount_249, 20)));
  v_partner_id UUID;
  v_role TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Owner admin privilege required.';
  END IF;

  IF v_name = '' THEN
    RAISE EXCEPTION 'Partner name is required.';
  END IF;

  IF char_length(v_code) < 3 OR char_length(v_code) > 24 OR v_code !~ '^[A-Z0-9_-]+$' THEN
    RAISE EXCEPTION 'Partner code must be 3–24 uppercase letters/numbers.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE referral_code = v_code AND id <> p_user_id
  ) THEN
    RAISE EXCEPTION 'Code % collides with an existing student referral code.', v_code;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.partners
    WHERE partner_code = v_code AND user_id <> p_user_id
  ) THEN
    RAISE EXCEPTION 'Partner code % is already assigned to another partner.', v_code;
  END IF;

  PERFORM set_config('app.allow_profile_system_write', 'on', true);
  PERFORM set_config('app.allow_partner_system_write', 'on', true);

  UPDATE public.profiles
  SET role = CASE WHEN role = 'admin' THEN 'admin' ELSE 'partner' END,
      updated_at = now()
  WHERE id = p_user_id
  RETURNING role INTO v_role;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'No profile found for this partner. The creator must sign in once first.';
  END IF;

  INSERT INTO public.partners (user_id, partner_name, partner_code, channel_link, discount_99, discount_249, is_active)
  VALUES (p_user_id, v_name, v_code, v_link, v_d99, v_d249, COALESCE(p_is_active, true))
  ON CONFLICT (user_id) DO UPDATE
    SET partner_name = EXCLUDED.partner_name,
        partner_code = EXCLUDED.partner_code,
        channel_link = EXCLUDED.channel_link,
        discount_99 = EXCLUDED.discount_99,
        discount_249 = EXCLUDED.discount_249,
        is_active = EXCLUDED.is_active,
        updated_at = now()
  RETURNING id INTO v_partner_id;

  RETURN jsonb_build_object(
    'ok', true,
    'partner_id', v_partner_id,
    'partner_code', v_code,
    'is_active', COALESCE(p_is_active, true),
    'access_role', v_role,
    'studio_path', '/partner'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_upsert_partner(UUID, TEXT, TEXT, TEXT, INT, INT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_upsert_partner(UUID, TEXT, TEXT, TEXT, INT, INT, BOOLEAN) TO authenticated;
