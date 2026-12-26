-- ---------------------------------------------------------------------
-- Migration 020 — restore a PAID student's Pass (owner action)
--
-- Problem seen in production on 26 Dec 2026: a student paid twice
-- (₹99 + ₹99, both payments.status = 'paid'), both subscription rows
-- ended up status = 'revoked' and profiles.pro_expires_at = NULL, so the
-- app correctly showed "no Pass" after every refresh while the ledger said
-- paid. There was no way back: admin_grant adds NEW days on top, which
-- gives away time the student did not buy, and admin_revoke_pass is
-- one-way.
--
-- This adds one explicit, idempotent admin action:
--   admin_restore_pass_from_payments(user_id)
--     → reactivates the subscription row that belongs to the latest PAID
--       payment, or inserts one if the row is gone, then rebuilds
--       profiles.pro_expires_at from it.
--     → { ok:true, plan_id, pro_expires_at } or
--       { ok:false, reason:'no_paid_payment'|'profile_missing' }.
--
-- It never runs automatically: a revoked Pass may be a refund or an abuse
-- block, so a human decides. It never invents days the student did not buy.
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_restore_pass_from_payments(p_target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pay public.payments%ROWTYPE;
  v_sub public.subscriptions%ROWTYPE;
  v_days int;
  v_ends timestamptz;
  v_profile_exists boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Owner admin privilege required.';
  END IF;

  SELECT * INTO v_pay FROM public.payments
  WHERE user_id = p_target_user_id
    AND status = 'paid'
  ORDER BY updated_at DESC NULLS LAST, created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'no_paid_payment');
  END IF;

  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_target_user_id) INTO v_profile_exists;
  IF NOT v_profile_exists THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'profile_missing');
  END IF;

  v_days := CASE WHEN v_pay.plan_id = 'pass_1y' THEN 365 ELSE 90 END;

  PERFORM set_config('app.allow_profile_system_write', 'on', true);

  -- Prefer the row this payment already produced; restoring is not re-selling.
  SELECT * INTO v_sub FROM public.subscriptions
  WHERE user_id = p_target_user_id
    AND razorpay_payment_id IS NOT NULL
    AND razorpay_payment_id = v_pay.razorpay_payment_id
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    v_ends := GREATEST(COALESCE(v_sub.ends_at, now()), now());
    UPDATE public.subscriptions
    SET status = 'active',
        ends_at = v_ends,
        plan = v_pay.plan_id
    WHERE id = v_sub.id;
  ELSE
    v_ends := GREATEST(now(), COALESCE((SELECT pro_expires_at FROM public.profiles WHERE id = p_target_user_id), now()))
      + make_interval(days => v_days);
    INSERT INTO public.subscriptions (user_id, plan, status, source, starts_at, ends_at, razorpay_order_id, razorpay_payment_id)
    VALUES (
      p_target_user_id, v_pay.plan_id, 'active', 'admin_grant', now(), v_ends,
      v_pay.razorpay_order_id, v_pay.razorpay_payment_id
    );
  END IF;

  UPDATE public.profiles
  SET pro_expires_at = GREATEST(COALESCE(pro_expires_at, v_ends), v_ends),
      active_plan_id = v_pay.plan_id,
      updated_at = now()
  WHERE id = p_target_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'plan_id', v_pay.plan_id,
    'pro_expires_at', v_ends,
    'payment_id', v_pay.razorpay_payment_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_restore_pass_from_payments(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_restore_pass_from_payments(uuid) TO authenticated;

COMMENT ON FUNCTION public.admin_restore_pass_from_payments(uuid) IS
  'Owner-only, idempotent repair: reactivate the entitlement that belongs to the latest PAID payment and rebuild profiles.pro_expires_at. Never auto-runs.';
