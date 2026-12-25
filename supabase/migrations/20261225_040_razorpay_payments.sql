-- =====================================================================
-- Migration 040 — Razorpay one-time Pass payments (ledger + fulfillment)
-- STATUS: APPLIED LIVE 2026-12-25 (owner-approved). Supabase migration
-- version 20261225152536, name razorpay_payments_040. Verified live:
-- payments columns/constraints/indexes, RLS enabled + 2 policies,
-- fulfill_razorpay_payment ACL = postgres+service_role only, triggers
-- trg_sync_profile_active_plan + extended guard, RPC smoke tests pass.
-- Additive + idempotent only (IF NOT EXISTS / CREATE OR REPLACE).
-- Reuses existing systems, no parallel tables for partners/referrals:
--   partners (discount_99/discount_249, is_active)      -> affiliate codes
--   partner_conversions (commission ledger)            -> Partner Dashboard
--   subscriptions (one active row per user, proven)    -> pass validity
--   profiles.pro_expires_at (canonical pass expiry; existing guard
--   trigger trg_guard_profiles_sensitive_columns protects it)
-- Pass validity mapping for the spec's (pass_expires_at, active_plan_id):
--   pass_expires_at  <=> profiles.pro_expires_at (pre-existing, kept canonical)
--   active_plan_id   <=> NEW profiles.active_plan_id (synced by trigger below)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Partner code controls (NULL = legacy behaviour: never expires,
--    unlimited uses, eligible for every plan). Enforced by the extended
--    validate_promo_code RPC and by /api/razorpay/validate-code.
-- ---------------------------------------------------------------------
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS code_expires_at timestamptz;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS max_uses integer;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS min_plan text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'partners_min_plan_check' AND conrelid = 'public.partners'::regclass) THEN
    ALTER TABLE public.partners ADD CONSTRAINT partners_min_plan_check
      CHECK (min_plan IS NULL OR min_plan IN ('pass_3m', 'pass_1y'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'partners_max_uses_check' AND conrelid = 'public.partners'::regclass) THEN
    ALTER TABLE public.partners ADD CONSTRAINT partners_max_uses_check
      CHECK (max_uses IS NULL OR max_uses > 0);
  END IF;
END $$;

-- ---------------------------------------------------------------------
-- 2) profiles.active_plan_id (written only via server RPCs/triggers;
--    protected by the extended guard trigger in section 7)
-- ---------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS active_plan_id text;

-- ---------------------------------------------------------------------
-- 3) payments ledger (one-time Razorpay Pass payments)
--    Written ONLY by /api/razorpay/* server functions (service_role).
--    final_amount_paise has a DB floor of 100 (₹1) and the invariant
--    original - discount = final is enforced by CHECK constraint.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id text NOT NULL CHECK (plan_id IN ('pass_3m', 'pass_1y')),
  original_amount_paise integer NOT NULL CHECK (original_amount_paise > 0),
  discount_paise integer NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  final_amount_paise integer NOT NULL CHECK (final_amount_paise >= 100),
  coupon_code text,
  affiliate_id uuid REFERENCES public.partners(id) ON DELETE SET NULL,
  referral_code text,
  razorpay_order_id text UNIQUE,
  razorpay_payment_id text UNIQUE,
  status text NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payments_amount_invariant
    CHECK (original_amount_paise - discount_paise = final_amount_paise)
);

COMMENT ON TABLE public.payments IS 'Razorpay one-time Pass payment ledger. Rows are created/fulfilled only by /api/razorpay/* via service_role + fulfill_razorpay_payment. Users read own rows; partners read only their attributed PAID rows; admins full access.';

CREATE INDEX IF NOT EXISTS idx_payments_user_created ON public.payments (user_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_payments_affiliate_status ON public.payments (affiliate_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_status_created ON public.payments (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_coupon_status ON public.payments (coupon_code, status);

-- ---------------------------------------------------------------------
-- 4) Strict RLS on payments: no INSERT/UPDATE/DELETE for normal users
--    or partners (no grants + no write policies). service_role bypasses
--    RLS for the API layer. Admins keep full Admin Studio access.
-- ---------------------------------------------------------------------
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payments_select_own_partner_admin ON public.payments;
CREATE POLICY payments_select_own_partner_admin ON public.payments
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_admin()
    OR (status = 'paid' AND affiliate_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.partners p
      WHERE p.id = affiliate_id AND p.user_id = auth.uid()
    ))
  );

DROP POLICY IF EXISTS payments_admin_all ON public.payments;
CREATE POLICY payments_admin_all ON public.payments
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

REVOKE ALL ON public.payments FROM anon, authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;

-- ---------------------------------------------------------------------
-- 5) fulfill_razorpay_payment — the single idempotent unlock path used
--    by BOTH /api/razorpay/verify and /api/razorpay/webhook (payment.
--    captured). Row-locked on the payments row: the first caller flips
--    created -> paid and does all side effects; every later caller
--    (webhook retry, duplicate verify) returns already_fulfilled and
--    can never double-extend the pass or double-credit a partner.
--    EXECUTE is granted to service_role ONLY (explicit REVOKEs matter:
--    Supabase default privileges auto-grant EXECUTE to anon on new fns).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fulfill_razorpay_payment(
  p_razorpay_payment_id text,
  p_razorpay_order_id text,
  p_amount_paise integer DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_pay public.payments%ROWTYPE;
  v_days int;
  v_plan_norm text;
  v_target public.profiles%ROWTYPE;
  v_new_expiry timestamptz;
  v_partner public.partners%ROWTYPE;
  v_existing_sales int := 0;
  v_tier text;
  v_commission int;
  v_referrer public.profiles%ROWTYPE;
  v_existing_ref public.student_referrals%ROWTYPE;
  v_ref_new_expiry timestamptz;
BEGIN
  IF COALESCE(trim(p_razorpay_payment_id), '') = '' AND COALESCE(trim(p_razorpay_order_id), '') = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'missing_identifiers');
  END IF;

  SELECT * INTO v_pay FROM public.payments
  WHERE (COALESCE(trim(p_razorpay_payment_id), '') <> '' AND razorpay_payment_id = trim(p_razorpay_payment_id))
     OR (COALESCE(trim(p_razorpay_order_id), '') <> '' AND razorpay_order_id = trim(p_razorpay_order_id))
  ORDER BY (razorpay_payment_id = trim(p_razorpay_payment_id)) DESC
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'payment_not_found');
  END IF;

  IF v_pay.status = 'paid' THEN
    RETURN jsonb_build_object(
      'ok', true, 'already_fulfilled', true,
      'pro_expires_at', (SELECT pro_expires_at FROM public.profiles WHERE id = v_pay.user_id),
      'active_plan_id', v_pay.plan_id, 'plan_id', v_pay.plan_id
    );
  END IF;

  IF v_pay.status = 'failed' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'payment_failed');
  END IF;

  IF p_amount_paise IS NOT NULL AND p_amount_paise <> v_pay.final_amount_paise THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'amount_mismatch');
  END IF;

  v_plan_norm := CASE WHEN v_pay.plan_id = 'pass_1y' THEN '1y_249' ELSE '3m_99' END;
  v_days := CASE WHEN v_pay.plan_id = 'pass_1y' THEN 365 ELSE 90 END;

  UPDATE public.payments
  SET status = 'paid',
      razorpay_payment_id = COALESCE(razorpay_payment_id, NULLIF(trim(p_razorpay_payment_id), '')),
      razorpay_order_id = COALESCE(razorpay_order_id, NULLIF(trim(p_razorpay_order_id), '')),
      updated_at = now()
  WHERE id = v_pay.id;

  PERFORM set_config('app.allow_profile_system_write', 'on', true);

  SELECT * INTO v_target FROM public.profiles WHERE id = v_pay.user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'profile_missing');
  END IF;

  -- Extend from existing future expiry when a pass is already active,
  -- otherwise from now() (spec) — identical to admin_activate logic.
  v_new_expiry := GREATEST(now(), COALESCE(v_target.pro_expires_at, now())) + make_interval(days => v_days);

  UPDATE public.profiles
  SET pro_expires_at = v_new_expiry,
      active_plan_id = v_pay.plan_id,
      updated_at = now()
  WHERE id = v_target.id;

  UPDATE public.subscriptions
  SET status = 'revoked'
  WHERE user_id = v_target.id AND status = 'active';

  INSERT INTO public.subscriptions (user_id, plan, status, source, starts_at, ends_at, razorpay_order_id, razorpay_payment_id)
  VALUES (
    v_target.id, v_pay.plan_id, 'active', 'razorpay', now(), v_new_expiry,
    COALESCE(v_pay.razorpay_order_id, NULLIF(trim(p_razorpay_order_id), '')),
    COALESCE(v_pay.razorpay_payment_id, NULLIF(trim(p_razorpay_payment_id), ''))
  );

  -- Affiliate attribution: recorded exactly once (paid transition above
  -- is guarded by the payments row lock). Partner Studio reads
  -- partner_conversions, so it updates automatically with zero fake rows:
  -- only ever inserted here for a verified PAID payment.
  IF v_pay.affiliate_id IS NOT NULL THEN
    SELECT * INTO v_partner FROM public.partners WHERE id = v_pay.affiliate_id FOR UPDATE;
    IF FOUND AND v_partner.is_active AND v_partner.user_id <> v_target.id THEN
      SELECT count(*)::INT INTO v_existing_sales
      FROM public.partner_conversions WHERE partner_id = v_partner.id;

      IF v_existing_sales > 100 THEN
        v_tier := 'elite'; v_commission := CASE WHEN v_plan_norm = '1y_249' THEN 80 ELSE 30 END;
      ELSIF v_existing_sales >= 26 THEN
        v_tier := 'pro'; v_commission := CASE WHEN v_plan_norm = '1y_249' THEN 65 ELSE 25 END;
      ELSE
        v_tier := 'base'; v_commission := CASE WHEN v_plan_norm = '1y_249' THEN 55 ELSE 20 END;
      END IF;

      INSERT INTO public.partner_conversions (
        partner_id, buyer_user_id, masked_buyer_email, plan_type,
        original_price, final_price_paid, commission_amount, tier_applied, payout_status
      ) VALUES (
        v_partner.id, v_target.id, public.mask_email(v_target.email), v_plan_norm,
        v_pay.original_amount_paise / 100, v_pay.final_amount_paise / 100,
        v_commission, v_tier, 'pending'
      );
    END IF;
  ELSIF v_pay.referral_code IS NOT NULL AND trim(v_pay.referral_code) <> '' THEN
    -- Student referral: mirror admin_activate_pass_with_attribution —
    -- mark converted once and grant the referrer +30 days exactly once.
    SELECT * INTO v_referrer FROM public.profiles
    WHERE referral_code = upper(trim(v_pay.referral_code)) FOR UPDATE;

    IF FOUND AND v_referrer.id <> v_target.id THEN
      SELECT * INTO v_existing_ref FROM public.student_referrals WHERE referee_id = v_target.id FOR UPDATE;

      IF NOT FOUND OR v_existing_ref.status <> 'converted' THEN
        IF FOUND AND v_existing_ref.referrer_id <> v_referrer.id THEN
          SELECT * INTO v_referrer FROM public.profiles WHERE id = v_existing_ref.referrer_id FOR UPDATE;
        END IF;

        IF FOUND AND v_referrer.id <> v_target.id THEN
          INSERT INTO public.student_referrals (referrer_id, referee_id, status, reward_days_granted, qualified_at, converted_at)
          VALUES (v_referrer.id, v_target.id, 'converted', 30, now(), now())
          ON CONFLICT (referee_id) DO UPDATE
            SET status = 'converted',
                converted_at = now(),
                qualified_at = COALESCE(public.student_referrals.qualified_at, now()),
                reward_days_granted = public.student_referrals.reward_days_granted + 30;

          v_ref_new_expiry := GREATEST(now(), COALESCE(v_referrer.pro_expires_at, now())) + interval '30 days';
          PERFORM set_config('app.allow_profile_system_write', 'on', true);
          UPDATE public.profiles
          SET pro_expires_at = v_ref_new_expiry, updated_at = now()
          WHERE id = v_referrer.id;
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true, 'already_fulfilled', false,
    'pro_expires_at', v_new_expiry, 'active_plan_id', v_pay.plan_id, 'plan_id', v_pay.plan_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.fulfill_razorpay_payment(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_razorpay_payment(text, text, integer) TO service_role;

-- ---------------------------------------------------------------------
-- 6) active_plan_id stays correct for EVERY grant path (manual-UPI
--    admin RPC, Razorpay fulfill, revoke) without touching those RPCs.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_profile_active_plan() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := COALESCE(NEW.user_id, OLD.user_id);
BEGIN
  IF v_uid IS NULL THEN
    RETURN NULL;
  END IF;
  PERFORM set_config('app.allow_profile_system_write', 'on', true);
  UPDATE public.profiles SET active_plan_id = (
    SELECT s.plan FROM public.subscriptions s
    WHERE s.user_id = v_uid AND s.status = 'active' AND s.ends_at IS NOT NULL AND s.ends_at > now()
    ORDER BY s.ends_at DESC LIMIT 1
  ), updated_at = now()
  WHERE id = v_uid;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_profile_active_plan ON public.subscriptions;
CREATE TRIGGER trg_sync_profile_active_plan
AFTER INSERT OR UPDATE OF status, ends_at, plan OR DELETE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.sync_profile_active_plan();

-- ---------------------------------------------------------------------
-- 7) Extend the sensitive-columns guard to active_plan_id (same logic
--    as the live function + the new column). System writes keep working
--    via the app.allow_profile_system_write GUC / service_role / admin.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profiles_sensitive_columns() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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
     OR NEW.active_plan_id IS DISTINCT FROM OLD.active_plan_id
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

-- ---------------------------------------------------------------------
-- 8) Extend validate_promo_code (same signature + return shape):
--    partner expiry, usage limit (verified conversions), and
--    email-based self-referral block. NULL columns preserve today's
--    behaviour exactly, so the manual-UPI preview path is unaffected
--    for existing partners.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validate_promo_code(p_code text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_code TEXT := upper(trim(COALESCE(p_code, '')));
  v_uid UUID := auth.uid();
  v_partner RECORD;
  v_student RECORD;
  v_buyer RECORD;
BEGIN
  IF v_code = '' OR char_length(v_code) > 24 THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'empty');
  END IF;

  SELECT p.id, p.user_id, p.partner_name, p.partner_code, p.discount_99, p.discount_249,
         p.code_expires_at, p.max_uses, p.min_plan, pe.email AS partner_email
  INTO v_partner
  FROM public.partners p
  LEFT JOIN public.profiles pe ON pe.id = p.user_id
  WHERE p.partner_code = v_code
    AND p.is_active = true
  LIMIT 1;

  IF FOUND THEN
    IF v_uid IS NOT NULL AND v_partner.user_id = v_uid THEN
      RETURN jsonb_build_object('valid', false, 'reason', 'self_code');
    END IF;

    IF v_partner.code_expires_at IS NOT NULL AND v_partner.code_expires_at <= now() THEN
      RETURN jsonb_build_object('valid', false, 'reason', 'expired');
    END IF;

    IF v_partner.max_uses IS NOT NULL AND (
      SELECT count(*)::int FROM public.partner_conversions WHERE partner_id = v_partner.id
    ) >= v_partner.max_uses THEN
      RETURN jsonb_build_object('valid', false, 'reason', 'usage_limit');
    END IF;

    IF v_uid IS NOT NULL AND v_partner.partner_email IS NOT NULL THEN
      SELECT email INTO v_buyer FROM public.profiles WHERE id = v_uid;
      IF FOUND AND lower(trim(COALESCE(v_buyer.email, ''))) = lower(trim(v_partner.partner_email)) THEN
        RETURN jsonb_build_object('valid', false, 'reason', 'self_code');
      END IF;
    END IF;

    RETURN jsonb_build_object(
      'valid', true,
      'type', 'partner',
      'code', v_partner.partner_code,
      'discount_99', COALESCE(v_partner.discount_99, 10),
      'discount_249', COALESCE(v_partner.discount_249, 20),
      'min_plan', v_partner.min_plan,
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

-- =====================================================================
-- Post-apply verification (read-only):
--   SELECT column_name FROM information_schema.columns
--     WHERE table_schema='public' AND table_name='payments' ORDER BY ordinal_position;
--   SELECT policyname, cmd FROM pg_policies WHERE tablename='payments';
--   SELECT proname, proacl FROM pg_proc WHERE proname='fulfill_razorpay_payment';
--   -- expect proacl: postgres + service_role execute only (NO anon/authenticated)
-- =====================================================================
