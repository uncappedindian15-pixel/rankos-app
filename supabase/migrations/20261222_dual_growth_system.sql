-- ============================================================================
-- RankVolt Dual Growth System Migration (Idempotent, Production-Grade)
-- 1. Student-to-Student Anti-Abuse Referral System (Zero-cash Pro rewards)
-- 2. Creator & Telegram Admin Partner/Affiliate System + Manual UPI Payouts
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Helper Utilities
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.mask_email(p_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_clean TEXT := trim(COALESCE(p_email, ''));
  v_at INT;
  v_local TEXT;
  v_domain TEXT;
BEGIN
  IF v_clean = '' THEN
    RETURN 'st***@rankvolt.in';
  END IF;
  v_at := position('@' IN v_clean);
  IF v_at <= 1 THEN
    RETURN left(v_clean, 2) || '***';
  END IF;
  v_local := substring(v_clean FROM 1 FOR v_at - 1);
  v_domain := substring(v_clean FROM v_at + 1);
  RETURN left(v_local, LEAST(2, char_length(v_local))) || '***@' || v_domain;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_chars CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code TEXT;
  v_i INT;
  v_exists BOOLEAN;
BEGIN
  LOOP
    v_code := 'RV';
    FOR v_i IN 1..5 LOOP
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::INT, 1);
    END LOOP;

    SELECT EXISTS (
      SELECT 1 FROM public.profiles WHERE referral_code = v_code
    ) INTO v_exists;

    IF NOT v_exists AND to_regclass('public.partners') IS NOT NULL THEN
      EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.partners WHERE partner_code = $1)'
        INTO v_exists
        USING v_code;
    END IF;

    EXIT WHEN NOT v_exists;
  END LOOP;
  RETURN v_code;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Extend public.profiles with Referral, Role & Pro Expiry Columns
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS pro_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS referral_code TEXT,
  ADD COLUMN IF NOT EXISTS referred_by_code TEXT,
  ADD COLUMN IF NOT EXISTS referred_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student',
  ADD COLUMN IF NOT EXISTS free_referral_days_earned INTEGER NOT NULL DEFAULT 0;

-- Enforce role & cap constraints idempotently
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check CHECK (role IN ('student', 'partner', 'admin'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_free_referral_days_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_free_referral_days_check CHECK (free_referral_days_earned >= 0 AND free_referral_days_earned <= 60);
  END IF;
END $$;

-- Backfill unique referral codes for existing profiles
UPDATE public.profiles
SET referral_code = public.generate_referral_code()
WHERE referral_code IS NULL OR trim(referral_code) = '';

-- Preserve existing owner account as admin role
UPDATE public.profiles
SET role = 'admin'
WHERE lower(email) = 'pushpendrasinghnitharwal@gmail.com'
  AND role <> 'admin';

-- Backfill pro_expires_at from currently active subscriptions
UPDATE public.profiles p
SET pro_expires_at = GREATEST(COALESCE(p.pro_expires_at, '-infinity'::timestamptz), s.max_ends_at)
FROM (
  SELECT user_id, MAX(ends_at) AS max_ends_at
  FROM public.subscriptions
  WHERE status = 'active' AND ends_at > now()
  GROUP BY user_id
) s
WHERE p.id = s.user_id;

ALTER TABLE public.profiles
  ALTER COLUMN referral_code SET DEFAULT public.generate_referral_code(),
  ALTER COLUMN referral_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_referral_code_unique_idx
  ON public.profiles (referral_code);

CREATE INDEX IF NOT EXISTS profiles_referred_by_code_idx
  ON public.profiles (referred_by_code)
  WHERE referred_by_code IS NOT NULL;

-- Expand subscriptions_source_check to allow referral trials/rewards if synced
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_source_check') THEN
    ALTER TABLE public.subscriptions DROP CONSTRAINT subscriptions_source_check;
  END IF;
  ALTER TABLE public.subscriptions
    ADD CONSTRAINT subscriptions_source_check
    CHECK (source IN ('beta', 'manual_upi', 'admin_grant', 'razorpay', 'referral_trial', 'referral_reward'));
END $$;

-- Keep handle_new_user() generating referral_code and owner role automatically
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := coalesce(new.email, '');
BEGIN
  INSERT INTO public.profiles (id, email, full_name, referral_code, role)
  VALUES (
    new.id,
    v_email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    public.generate_referral_code(),
    CASE WHEN lower(v_email) = 'pushpendrasinghnitharwal@gmail.com' THEN 'admin' ELSE 'student' END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

-- Unify has_active_pass() across subscriptions AND profiles.pro_expires_at
CREATE OR REPLACE FUNCTION public.has_active_pass()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = auth.uid() AND status = 'active' AND ends_at > now()
  )
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND pro_expires_at IS NOT NULL AND pro_expires_at > now()
  );
$$;

-- Strict column-level guard: block browser clients from directly mutating
-- pro_expires_at, referral_code, referred_by_code, referred_by_user_id, role,
-- or free_referral_days_earned. Only SECURITY DEFINER RPCs (setting transaction
-- flag app.allow_profile_system_write = 'on') or DB migrations/admin may write.
CREATE OR REPLACE FUNCTION public.guard_profiles_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('app.allow_profile_system_write', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.pro_expires_at IS DISTINCT FROM OLD.pro_expires_at
     OR NEW.referral_code IS DISTINCT FROM OLD.referral_code
     OR NEW.referred_by_code IS DISTINCT FROM OLD.referred_by_code
     OR NEW.referred_by_user_id IS DISTINCT FROM OLD.referred_by_user_id
     OR NEW.role IS DISTINCT FROM OLD.role
     OR NEW.free_referral_days_earned IS DISTINCT FROM OLD.free_referral_days_earned THEN
    RAISE EXCEPTION 'Protected profile growth/pass fields can only be updated via server RPCs.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profiles_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_guard_profiles_sensitive_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profiles_sensitive_columns();

-- ----------------------------------------------------------------------------
-- 3. student_referrals Table
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.student_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  referee_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'signed_up' CHECK (status IN ('signed_up', 'qualified', 'converted')),
  reward_days_granted INTEGER NOT NULL DEFAULT 0 CHECK (reward_days_granted >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  qualified_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ,
  CONSTRAINT student_referrals_no_self_ref CHECK (referrer_id <> referee_id)
);

CREATE INDEX IF NOT EXISTS student_referrals_referrer_idx
  ON public.student_referrals (referrer_id, created_at DESC);

ALTER TABLE public.student_referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS student_referrals_select_own_or_admin ON public.student_referrals;
CREATE POLICY student_referrals_select_own_or_admin
  ON public.student_referrals
  FOR SELECT
  USING (auth.uid() = referrer_id OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. partners Table (YouTubers & Telegram Admins)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  partner_name TEXT NOT NULL,
  partner_code TEXT NOT NULL UNIQUE,
  channel_link TEXT NOT NULL DEFAULT '',
  upi_id TEXT,
  discount_99 INTEGER NOT NULL DEFAULT 10 CHECK (discount_99 >= 0 AND discount_99 <= 50),
  discount_249 INTEGER NOT NULL DEFAULT 20 CHECK (discount_249 >= 0 AND discount_249 <= 100),
  total_clicks INTEGER NOT NULL DEFAULT 0 CHECK (total_clicks >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT partners_code_format_check CHECK (partner_code = upper(trim(partner_code)) AND char_length(partner_code) BETWEEN 3 AND 24)
);

ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS partners_select_own_or_admin ON public.partners;
CREATE POLICY partners_select_own_or_admin
  ON public.partners
  FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS partners_update_own_upi ON public.partners;
CREATE POLICY partners_update_own_upi
  ON public.partners
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS partners_admin_all ON public.partners;
CREATE POLICY partners_admin_all
  ON public.partners
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Partner self-update guard: partner may update ONLY upi_id
CREATE OR REPLACE FUNCTION public.guard_partners_self_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();

  IF current_setting('app.allow_partner_system_write', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF current_user IN ('postgres', 'supabase_admin', 'service_role') OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.partner_name IS DISTINCT FROM OLD.partner_name
     OR NEW.partner_code IS DISTINCT FROM OLD.partner_code
     OR NEW.channel_link IS DISTINCT FROM OLD.channel_link
     OR NEW.discount_99 IS DISTINCT FROM OLD.discount_99
     OR NEW.discount_249 IS DISTINCT FROM OLD.discount_249
     OR NEW.total_clicks IS DISTINCT FROM OLD.total_clicks
     OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Partners may only update their own UPI ID.';
  END IF;

  NEW.upi_id := NULLIF(trim(COALESCE(NEW.upi_id, '')), '');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_partners_self_update ON public.partners;
CREATE TRIGGER trg_guard_partners_self_update
  BEFORE UPDATE ON public.partners
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_partners_self_update();

-- ----------------------------------------------------------------------------
-- 5. partner_payouts Table
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.partner_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  upi_id TEXT NOT NULL,
  utr_number TEXT NOT NULL,
  admin_note TEXT,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS partner_payouts_partner_idx
  ON public.partner_payouts (partner_id, paid_at DESC);

ALTER TABLE public.partner_payouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS partner_payouts_select_own_or_admin ON public.partner_payouts;
CREATE POLICY partner_payouts_select_own_or_admin
  ON public.partner_payouts
  FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.partners p
      WHERE p.id = partner_payouts.partner_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS partner_payouts_admin_write ON public.partner_payouts;
CREATE POLICY partner_payouts_admin_write
  ON public.partner_payouts
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. partner_conversions Table
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.partner_conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
  buyer_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  masked_buyer_email TEXT NOT NULL,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('3m_99', '1y_249')),
  original_price INTEGER NOT NULL CHECK (original_price >= 0),
  final_price_paid INTEGER NOT NULL CHECK (final_price_paid >= 0),
  commission_amount INTEGER NOT NULL CHECK (commission_amount >= 0),
  tier_applied TEXT NOT NULL CHECK (tier_applied IN ('base', 'pro', 'elite')),
  payout_status TEXT NOT NULL DEFAULT 'pending' CHECK (payout_status IN ('pending', 'paid')),
  payout_id UUID REFERENCES public.partner_payouts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS partner_conversions_partner_status_idx
  ON public.partner_conversions (partner_id, payout_status, created_at DESC);

CREATE INDEX IF NOT EXISTS partner_conversions_buyer_idx
  ON public.partner_conversions (buyer_user_id);

ALTER TABLE public.partner_conversions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS partner_conversions_select_own_or_admin ON public.partner_conversions;
CREATE POLICY partner_conversions_select_own_or_admin
  ON public.partner_conversions
  FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.partners p
      WHERE p.id = partner_conversions.partner_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS partner_conversions_admin_write ON public.partner_conversions;
CREATE POLICY partner_conversions_admin_write
  ON public.partner_conversions
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. SECURITY DEFINER Atomic RPC Functions
-- ----------------------------------------------------------------------------

-- 7.1 track_partner_click(p_code TEXT)
CREATE OR REPLACE FUNCTION public.track_partner_click(p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT := upper(trim(COALESCE(p_code, '')));
  v_rows INT := 0;
BEGIN
  IF v_code = '' OR char_length(v_code) > 24 THEN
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

-- 7.2 validate_promo_code(p_code TEXT)
CREATE OR REPLACE FUNCTION public.validate_promo_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT := upper(trim(COALESCE(p_code, '')));
  v_uid UUID := auth.uid();
  v_partner RECORD;
  v_student RECORD;
BEGIN
  IF v_code = '' OR char_length(v_code) > 24 THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'empty');
  END IF;

  SELECT id, user_id, partner_name, partner_code, discount_99, discount_249
  INTO v_partner
  FROM public.partners
  WHERE partner_code = v_code
    AND is_active = true
  LIMIT 1;

  IF FOUND THEN
    IF v_uid IS NOT NULL AND v_partner.user_id = v_uid THEN
      RETURN jsonb_build_object('valid', false, 'reason', 'self_code');
    END IF;
    RETURN jsonb_build_object(
      'valid', true,
      'type', 'partner',
      'code', v_partner.partner_code,
      'discount_99', COALESCE(v_partner.discount_99, 10),
      'discount_249', COALESCE(v_partner.discount_249, 20),
      'label', v_partner.partner_name || ' Creator Code'
    );
  END IF;

  SELECT id, referral_code
  INTO v_student
  FROM public.profiles
  WHERE referral_code = v_code
  LIMIT 1;

  IF FOUND THEN
    IF v_uid IS NOT NULL AND v_student.id = v_uid THEN
      RETURN jsonb_build_object('valid', false, 'reason', 'self_code');
    END IF;
    RETURN jsonb_build_object(
      'valid', true,
      'type', 'student',
      'code', v_student.referral_code,
      'discount_99', 10,
      'discount_249', 20,
      'label', 'Friend Referral Code'
    );
  END IF;

  RETURN jsonb_build_object('valid', false, 'reason', 'not_found');
END;
$$;

-- 7.3 bind_referral_on_signup(p_code TEXT)
CREATE OR REPLACE FUNCTION public.bind_referral_on_signup(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_code TEXT := upper(trim(COALESCE(p_code, '')));
  v_me RECORD;
  v_partner RECORD;
  v_referrer RECORD;
  v_new_expiry TIMESTAMPTZ;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('bound', false, 'reason', 'unauthenticated');
  END IF;

  IF v_code = '' OR char_length(v_code) > 24 THEN
    RETURN jsonb_build_object('bound', false, 'reason', 'invalid_code');
  END IF;

  SELECT id, referral_code, referred_by_code, pro_expires_at
  INTO v_me
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('bound', false, 'reason', 'profile_missing');
  END IF;

  -- Locked once on first signup
  IF v_me.referred_by_code IS NOT NULL AND trim(v_me.referred_by_code) <> '' THEN
    RETURN jsonb_build_object('bound', false, 'reason', 'already_bound', 'referred_by_code', v_me.referred_by_code);
  END IF;

  -- Prevent self-referral
  IF upper(v_me.referral_code) = v_code THEN
    RETURN jsonb_build_object('bound', false, 'reason', 'self_referral');
  END IF;

  PERFORM set_config('app.allow_profile_system_write', 'on', true);

  -- Check active partner code first
  SELECT id, user_id, partner_code, partner_name
  INTO v_partner
  FROM public.partners
  WHERE partner_code = v_code
    AND is_active = true
  LIMIT 1;

  IF FOUND THEN
    IF v_partner.user_id = v_uid THEN
      RETURN jsonb_build_object('bound', false, 'reason', 'self_referral');
    END IF;

    UPDATE public.profiles
    SET referred_by_code = v_partner.partner_code,
        referred_by_user_id = v_partner.user_id,
        updated_at = now()
    WHERE id = v_uid;

    RETURN jsonb_build_object(
      'bound', true,
      'type', 'partner',
      'code', v_partner.partner_code,
      'partner_name', v_partner.partner_name,
      'trial_days', 0
    );
  END IF;

  -- Otherwise check student referral_code
  SELECT id, referral_code
  INTO v_referrer
  FROM public.profiles
  WHERE referral_code = v_code
  LIMIT 1;

  IF FOUND THEN
    IF v_referrer.id = v_uid THEN
      RETURN jsonb_build_object('bound', false, 'reason', 'self_referral');
    END IF;

    v_new_expiry := GREATEST(now(), COALESCE(v_me.pro_expires_at, now())) + interval '3 days';

    UPDATE public.profiles
    SET referred_by_code = v_referrer.referral_code,
        referred_by_user_id = v_referrer.id,
        pro_expires_at = v_new_expiry,
        updated_at = now()
    WHERE id = v_uid;

    INSERT INTO public.student_referrals (referrer_id, referee_id, status, reward_days_granted)
    VALUES (v_referrer.id, v_uid, 'signed_up', 0)
    ON CONFLICT (referee_id) DO NOTHING;

    RETURN jsonb_build_object(
      'bound', true,
      'type', 'student',
      'code', v_referrer.referral_code,
      'trial_days', 3,
      'pro_expires_at', v_new_expiry
    );
  END IF;

  RETURN jsonb_build_object('bound', false, 'reason', 'not_found');
END;
$$;

-- 7.4 qualify_student_referral_on_test_submit()
CREATE OR REPLACE FUNCTION public.qualify_student_referral_on_test_submit()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ref RECORD;
  v_referrer RECORD;
  v_prev_qualified INT := 0;
  v_new_ordinal INT := 0;
  v_raw_days INT := 5;
  v_remaining_cap INT := 0;
  v_grant_days INT := 0;
  v_new_expiry TIMESTAMPTZ;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('qualified', false, 'reason', 'unauthenticated');
  END IF;

  SELECT *
  INTO v_ref
  FROM public.student_referrals
  WHERE referee_id = v_uid
    AND status = 'signed_up'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('qualified', false, 'reason', 'no_pending_referral');
  END IF;

  SELECT id, pro_expires_at, free_referral_days_earned
  INTO v_referrer
  FROM public.profiles
  WHERE id = v_ref.referrer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('qualified', false, 'reason', 'referrer_missing');
  END IF;

  SELECT count(*)::INT
  INTO v_prev_qualified
  FROM public.student_referrals
  WHERE referrer_id = v_ref.referrer_id
    AND status IN ('qualified', 'converted');

  v_new_ordinal := v_prev_qualified + 1;
  -- +5 days per qualified friend + automatic +5 days milestone bonus on 5th qualified friend (30d total)
  v_raw_days := CASE WHEN v_new_ordinal = 5 THEN 10 ELSE 5 END;

  v_remaining_cap := GREATEST(0, 60 - COALESCE(v_referrer.free_referral_days_earned, 0));
  v_grant_days := LEAST(v_raw_days, v_remaining_cap);

  PERFORM set_config('app.allow_profile_system_write', 'on', true);

  UPDATE public.student_referrals
  SET status = 'qualified',
      qualified_at = now(),
      reward_days_granted = v_grant_days
  WHERE id = v_ref.id;

  IF v_grant_days > 0 THEN
    v_new_expiry := GREATEST(now(), COALESCE(v_referrer.pro_expires_at, now())) + make_interval(days => v_grant_days);

    UPDATE public.profiles
    SET free_referral_days_earned = COALESCE(free_referral_days_earned, 0) + v_grant_days,
        pro_expires_at = v_new_expiry,
        updated_at = now()
    WHERE id = v_referrer.id;
  END IF;

  RETURN jsonb_build_object(
    'qualified', true,
    'reward_days_granted', v_grant_days,
    'qualified_ordinal', v_new_ordinal,
    'milestone_bonus', (v_new_ordinal = 5),
    'cap_reached', (v_remaining_cap = 0)
  );
END;
$$;

-- 7.5 admin_activate_pass_with_attribution(p_target_user_id, p_plan_type, p_applied_code)
CREATE OR REPLACE FUNCTION public.admin_activate_pass_with_attribution(
  p_target_user_id UUID,
  p_plan_type TEXT,
  p_applied_code TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan_norm TEXT;
  v_sub_plan TEXT;
  v_days INT;
  v_target RECORD;
  v_code TEXT;
  v_price_3m INT := 99;
  v_price_1y INT := 249;
  v_original_price INT;
  v_discount INT := 0;
  v_final_paid INT;
  v_new_expiry TIMESTAMPTZ;
  v_partner RECORD;
  v_existing_sales INT := 0;
  v_tier TEXT;
  v_commission INT;
  v_referrer RECORD;
  v_existing_ref RECORD;
  v_ref_new_expiry TIMESTAMPTZ;
  v_attribution TEXT := 'none';
  v_conversion_id UUID := NULL;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Owner admin privilege required.';
  END IF;

  IF p_plan_type IN ('1y_249', 'pass_1y') THEN
    v_plan_norm := '1y_249';
    v_sub_plan := 'pass_1y';
    v_days := 365;
  ELSIF p_plan_type IN ('3m_99', 'pass_3m') THEN
    v_plan_norm := '3m_99';
    v_sub_plan := 'pass_3m';
    v_days := 90;
  ELSE
    RAISE EXCEPTION 'Invalid plan type: % (expected 3m_99 or 1y_249)', p_plan_type;
  END IF;

  SELECT id, email, full_name, referred_by_code, pro_expires_at
  INTO v_target
  FROM public.profiles
  WHERE id = p_target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user profile not found.';
  END IF;

  -- Load configured prices from app_settings if available
  SELECT
    COALESCE((value ->> 'price3m')::INT, 99),
    COALESCE((value ->> 'price1y')::INT, 249)
  INTO v_price_3m, v_price_1y
  FROM public.app_settings
  WHERE key = 'pass'
  LIMIT 1;

  v_original_price := CASE WHEN v_plan_norm = '1y_249' THEN COALESCE(v_price_1y, 249) ELSE COALESCE(v_price_3m, 99) END;
  v_code := upper(trim(COALESCE(NULLIF(trim(COALESCE(p_applied_code, '')), ''), COALESCE(v_target.referred_by_code, ''))));

  -- Extend target student's Pro expiry atomically
  v_new_expiry := GREATEST(now(), COALESCE(v_target.pro_expires_at, now())) + make_interval(days => v_days);

  PERFORM set_config('app.allow_profile_system_write', 'on', true);

  UPDATE public.profiles
  SET pro_expires_at = v_new_expiry,
      updated_at = now()
  WHERE id = v_target.id;

  -- Synchronize public.subscriptions cleanly (one active pass row)
  UPDATE public.subscriptions
  SET status = 'revoked'
  WHERE user_id = v_target.id
    AND status = 'active';

  INSERT INTO public.subscriptions (user_id, plan, status, source, starts_at, ends_at, granted_by)
  VALUES (v_target.id, v_sub_plan, 'active', 'manual_upi', now(), v_new_expiry, auth.uid());

  -- Resolve attribution (partner first, else student referrer)
  IF v_code <> '' THEN
    SELECT *
    INTO v_partner
    FROM public.partners
    WHERE partner_code = v_code
      AND is_active = true
    FOR UPDATE;

    IF FOUND AND v_partner.user_id <> v_target.id THEN
      SELECT count(*)::INT
      INTO v_existing_sales
      FROM public.partner_conversions
      WHERE partner_id = v_partner.id;

      IF v_existing_sales > 100 THEN
        v_tier := 'elite';
        v_commission := CASE WHEN v_plan_norm = '1y_249' THEN 80 ELSE 30 END;
      ELSIF v_existing_sales >= 26 THEN
        v_tier := 'pro';
        v_commission := CASE WHEN v_plan_norm = '1y_249' THEN 65 ELSE 25 END;
      ELSE
        v_tier := 'base';
        v_commission := CASE WHEN v_plan_norm = '1y_249' THEN 55 ELSE 20 END;
      END IF;

      v_discount := CASE WHEN v_plan_norm = '1y_249' THEN COALESCE(v_partner.discount_249, 20) ELSE COALESCE(v_partner.discount_99, 10) END;
      v_final_paid := GREATEST(0, v_original_price - v_discount);

      INSERT INTO public.partner_conversions (
        partner_id,
        buyer_user_id,
        masked_buyer_email,
        plan_type,
        original_price,
        final_price_paid,
        commission_amount,
        tier_applied,
        payout_status
      ) VALUES (
        v_partner.id,
        v_target.id,
        public.mask_email(v_target.email),
        v_plan_norm,
        v_original_price,
        v_final_paid,
        v_commission,
        v_tier,
        'pending'
      )
      RETURNING id INTO v_conversion_id;

      v_attribution := 'partner';
    ELSE
      SELECT id, pro_expires_at, referral_code
      INTO v_referrer
      FROM public.profiles
      WHERE referral_code = v_code
      FOR UPDATE;

      IF FOUND AND v_referrer.id <> v_target.id THEN
        SELECT id, referrer_id, status
        INTO v_existing_ref
        FROM public.student_referrals
        WHERE referee_id = v_target.id
        FOR UPDATE;

        IF FOUND AND v_existing_ref.status = 'converted' THEN
          v_attribution := 'student_already_converted';
        ELSE
          IF FOUND AND v_existing_ref.referrer_id <> v_referrer.id THEN
            SELECT id, pro_expires_at, referral_code
            INTO v_referrer
            FROM public.profiles
            WHERE id = v_existing_ref.referrer_id
            FOR UPDATE;
          END IF;

          -- Mark referral converted & award +30 days (exempt from 60-day free-signup cap)
          INSERT INTO public.student_referrals (referrer_id, referee_id, status, reward_days_granted, qualified_at, converted_at)
          VALUES (v_referrer.id, v_target.id, 'converted', 30, now(), now())
          ON CONFLICT (referee_id) DO UPDATE
            SET status = 'converted',
                converted_at = now(),
                qualified_at = COALESCE(public.student_referrals.qualified_at, now()),
                reward_days_granted = public.student_referrals.reward_days_granted + 30;

          v_ref_new_expiry := GREATEST(now(), COALESCE(v_referrer.pro_expires_at, now())) + interval '30 days';

          UPDATE public.profiles
          SET pro_expires_at = v_ref_new_expiry,
              updated_at = now()
          WHERE id = v_referrer.id;

          v_attribution := 'student';
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'target_user_id', v_target.id,
    'plan_type', v_plan_norm,
    'days_added', v_days,
    'pro_expires_at', v_new_expiry,
    'applied_code', NULLIF(v_code, ''),
    'attribution_type', v_attribution,
    'conversion_id', v_conversion_id,
    'commission_amount', COALESCE(v_commission, 0),
    'tier_applied', v_tier
  );
END;
$$;

-- 7.6 admin_settle_partner_payout(p_partner_id, p_utr_number, p_admin_note)
CREATE OR REPLACE FUNCTION public.admin_settle_partner_payout(
  p_partner_id UUID,
  p_utr_number TEXT,
  p_admin_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_utr TEXT := trim(COALESCE(p_utr_number, ''));
  v_partner RECORD;
  v_total_pending INT := 0;
  v_count_pending INT := 0;
  v_payout_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Owner admin privilege required.';
  END IF;

  IF v_utr = '' THEN
    RAISE EXCEPTION 'UPI UTR number is required to settle payout.';
  END IF;

  SELECT *
  INTO v_partner
  FROM public.partners
  WHERE id = p_partner_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Partner not found.';
  END IF;

  IF trim(COALESCE(v_partner.upi_id, '')) = '' THEN
    RAISE EXCEPTION 'Partner has not saved a UPI ID yet.';
  END IF;

  SELECT COALESCE(SUM(commission_amount), 0)::INT, COUNT(*)::INT
  INTO v_total_pending, v_count_pending
  FROM public.partner_conversions
  WHERE partner_id = p_partner_id
    AND payout_status = 'pending';

  IF v_total_pending <= 0 OR v_count_pending = 0 THEN
    RAISE EXCEPTION 'No pending commission available to settle for this partner.';
  END IF;

  INSERT INTO public.partner_payouts (partner_id, amount, upi_id, utr_number, admin_note)
  VALUES (p_partner_id, v_total_pending, trim(v_partner.upi_id), v_utr, NULLIF(trim(COALESCE(p_admin_note, '')), ''))
  RETURNING id INTO v_payout_id;

  UPDATE public.partner_conversions
  SET payout_status = 'paid',
      payout_id = v_payout_id
  WHERE partner_id = p_partner_id
    AND payout_status = 'pending';

  RETURN jsonb_build_object(
    'ok', true,
    'payout_id', v_payout_id,
    'partner_id', p_partner_id,
    'amount', v_total_pending,
    'conversions_settled', v_count_pending,
    'upi_id', trim(v_partner.upi_id),
    'utr_number', v_utr
  );
END;
$$;

-- 7.7 admin_upsert_partner (Owner creates/updates creator partner cleanly)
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
  WHERE id = p_user_id;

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
    'is_active', COALESCE(p_is_active, true)
  );
END;
$$;

-- 7.8 admin_revoke_pass (synchronizes subscriptions + profiles.pro_expires_at)
CREATE OR REPLACE FUNCTION public.admin_revoke_pass(p_target_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Owner admin privilege required.';
  END IF;

  PERFORM set_config('app.allow_profile_system_write', 'on', true);

  UPDATE public.subscriptions
  SET status = 'revoked'
  WHERE user_id = p_target_user_id
    AND status = 'active';

  UPDATE public.profiles
  SET pro_expires_at = NULL,
      updated_at = now()
  WHERE id = p_target_user_id;

  RETURN jsonb_build_object('ok', true, 'user_id', p_target_user_id);
END;
$$;

-- 7.9 get_my_referral_dashboard() (privacy-safe student Refer & Earn payload)
CREATE OR REPLACE FUNCTION public.get_my_referral_dashboard()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_me RECORD;
  v_friends JSONB := '[]'::jsonb;
  v_qualified INT := 0;
  v_converted INT := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'unauthenticated');
  END IF;

  SELECT id, referral_code, referred_by_code, pro_expires_at, free_referral_days_earned, role
  INTO v_me
  FROM public.profiles
  WHERE id = v_uid;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'profile_missing');
  END IF;

  SELECT
    COALESCE(jsonb_agg(
      jsonb_build_object(
        'id', sr.id,
        'status', sr.status,
        'reward_days_granted', sr.reward_days_granted,
        'created_at', sr.created_at,
        'qualified_at', sr.qualified_at,
        'converted_at', sr.converted_at,
        'masked_name', COALESCE(NULLIF(split_part(trim(COALESCE(p.full_name, '')), ' ', 1), ''), 'Aspirant'),
        'masked_email', public.mask_email(p.email)
      )
      ORDER BY sr.created_at DESC
    ), '[]'::jsonb),
    COUNT(*) FILTER (WHERE sr.status IN ('qualified', 'converted'))::INT,
    COUNT(*) FILTER (WHERE sr.status = 'converted')::INT
  INTO v_friends, v_qualified, v_converted
  FROM public.student_referrals sr
  LEFT JOIN public.profiles p ON p.id = sr.referee_id
  WHERE sr.referrer_id = v_uid;

  RETURN jsonb_build_object(
    'referral_code', v_me.referral_code,
    'referred_by_code', v_me.referred_by_code,
    'pro_expires_at', v_me.pro_expires_at,
    'free_referral_days_earned', COALESCE(v_me.free_referral_days_earned, 0),
    'role', v_me.role,
    'qualified_count', v_qualified,
    'converted_count', v_converted,
    'referrals', v_friends
  );
END;
$$;

-- 7.10 get_partner_dashboard() (live Creator Partner Studio payload)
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
  v_signups INT := 0;
  v_conversions JSONB := '[]'::jsonb;
  v_payouts JSONB := '[]'::jsonb;
  v_total_sales INT := 0;
  v_sales_99 INT := 0;
  v_sales_249 INT := 0;
  v_pending_payout INT := 0;
  v_paid_out INT := 0;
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

  SELECT COUNT(*)::INT
  INTO v_signups
  FROM public.profiles
  WHERE referred_by_code = v_partner.partner_code;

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
    COALESCE(SUM(pc.commission_amount) FILTER (WHERE pc.payout_status = 'pending'), 0)::INT,
    COALESCE(SUM(pc.commission_amount) FILTER (WHERE pc.payout_status = 'paid'), 0)::INT
  INTO v_conversions, v_total_sales, v_sales_99, v_sales_249, v_pending_payout, v_paid_out
  FROM public.partner_conversions pc
  WHERE pc.partner_id = v_partner.id;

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

  v_tier := CASE
    WHEN v_total_sales > 100 THEN 'elite'
    WHEN v_total_sales >= 26 THEN 'pro'
    ELSE 'base'
  END;

  RETURN jsonb_build_object(
    'partner', jsonb_build_object(
      'id', v_partner.id,
      'partner_name', v_partner.partner_name,
      'partner_code', v_partner.partner_code,
      'channel_link', v_partner.channel_link,
      'upi_id', v_partner.upi_id,
      'discount_99', v_partner.discount_99,
      'discount_249', v_partner.discount_249,
      'total_clicks', v_partner.total_clicks,
      'is_active', v_partner.is_active,
      'created_at', v_partner.created_at
    ),
    'stats', jsonb_build_object(
      'total_clicks', v_partner.total_clicks,
      'total_signups', v_signups,
      'total_sales', v_total_sales,
      'sales_99', v_sales_99,
      'sales_249', v_sales_249,
      'pending_payout', v_pending_payout,
      'total_paid_out', v_paid_out,
      'current_tier', v_tier
    ),
    'conversions', v_conversions,
    'payouts', v_payouts
  );
END;
$$;

-- 7.11 admin_list_partners_summary() (Owner Partners + Weekly Payouts feed)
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
      'partner_name', pt.partner_name,
      'partner_code', pt.partner_code,
      'channel_link', pt.channel_link,
      'upi_id', pt.upi_id,
      'discount_99', pt.discount_99,
      'discount_249', pt.discount_249,
      'total_clicks', pt.total_clicks,
      'is_active', pt.is_active,
      'created_at', pt.created_at,
      'total_signups', (SELECT COUNT(*)::INT FROM public.profiles u WHERE u.referred_by_code = pt.partner_code),
      'total_conversions', COALESCE(conv.total_sales, 0),
      'sales_99', COALESCE(conv.sales_99, 0),
      'sales_249', COALESCE(conv.sales_249, 0),
      'pending_payout', COALESCE(conv.pending_payout, 0),
      'pending_count', COALESCE(conv.pending_count, 0),
      'paid_out_total', COALESCE(conv.paid_out_total, 0),
      'current_tier', CASE
        WHEN COALESCE(conv.total_sales, 0) > 100 THEN 'elite'
        WHEN COALESCE(conv.total_sales, 0) >= 26 THEN 'pro'
        ELSE 'base'
      END
    ) AS row_obj
    FROM public.partners pt
    JOIN public.profiles pr ON pr.id = pt.user_id
    LEFT JOIN (
      SELECT
        partner_id,
        COUNT(*)::INT AS total_sales,
        COUNT(*) FILTER (WHERE plan_type = '3m_99')::INT AS sales_99,
        COUNT(*) FILTER (WHERE plan_type = '1y_249')::INT AS sales_249,
        COALESCE(SUM(commission_amount) FILTER (WHERE payout_status = 'pending'), 0)::INT AS pending_payout,
        COUNT(*) FILTER (WHERE payout_status = 'pending')::INT AS pending_count,
        COALESCE(SUM(commission_amount) FILTER (WHERE payout_status = 'paid'), 0)::INT AS paid_out_total
      FROM public.partner_conversions
      GROUP BY partner_id
    ) conv ON conv.partner_id = pt.id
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

-- ----------------------------------------------------------------------------
-- 8. Explicit Execute Grants
-- ----------------------------------------------------------------------------

GRANT EXECUTE ON FUNCTION public.track_partner_click(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_promo_code(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bind_referral_on_signup(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.qualify_student_referral_on_test_submit() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_referral_dashboard() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_partner_dashboard() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_activate_pass_with_attribution(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_settle_partner_payout(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_partner(UUID, TEXT, TEXT, TEXT, INT, INT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_revoke_pass(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_partners_summary() TO authenticated;
