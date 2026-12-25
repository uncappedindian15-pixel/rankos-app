/**
 * POST /api/razorpay/create-order
 * Body: { plan_id, code? } — plan_id ∈ { pass_3m, pass_1y }
 * Header: Authorization: Bearer <Supabase JWT>  (required)
 *
 * Server-authoritative: the payable amount is recomputed here from the
 * plan price and the validated code — any client-supplied amount is
 * ignored. Creates the Razorpay order, saves a `created` payments row,
 * and returns { order_id, amount, currency } (+ pricing preview).
 */
import {
  PLANS,
  createRazorpayOrder,
  getAuthedUser,
  getServiceClient,
  methodGuard,
  parseJsonBody,
  razorpayConfig,
  resolveCodePricing,
  sendJson,
  sendNotConfigured,
} from './_lib.js';

export default async function handler(req, res) {
  if (!methodGuard(req, res)) return;

  const { keyId, secret } = razorpayConfig();
  const service = getServiceClient();
  if (!keyId || !secret) return sendNotConfigured(res, ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET']);
  if (!service) return sendNotConfigured(res, ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']);

  const user = await getAuthedUser(req);
  if (!user) return sendJson(res, 401, { ok: false, error: 'unauthenticated' });

  const body = parseJsonBody(req);
  const planId = String(body.plan_id || body.planId || '');
  const plan = PLANS[planId];
  const rawCode = body.code || body.coupon_code || body.promoCode || '';

  if (!plan) return sendJson(res, 400, { ok: false, error: 'invalid_plan' });

  // Server-authoritative pricing: recompute from plan + validated code.
  // A code that is supplied but no longer valid fails the order outright
  // (400) — checkout must never open at a price different from preview.
  let pricing = {
    originalPaise: plan.amountPaise,
    discountPaise: 0,
    finalPaise: plan.amountPaise,
    discountRupees: 0,
  };
  let resolved = null;
  if (String(rawCode).trim()) {
    resolved = await resolveCodePricing(service, {
      code: rawCode,
      planId,
      buyerUserId: user.id,
      buyerEmail: user.email || '',
    });
    if (!resolved.valid) {
      return sendJson(res, 400, {
        ok: false,
        error: 'invalid_code',
        reason: resolved.reason || 'invalid_code',
      });
    }
    pricing = {
      originalPaise: resolved.originalPaise,
      discountPaise: resolved.discountPaise,
      finalPaise: resolved.finalPaise,
      discountRupees: resolved.discountRupees,
    };
  }
  if (pricing.finalPaise < 100) {
    return sendJson(res, 400, { ok: false, error: 'invalid_plan' });
  }

  // Create the Razorpay order first (server amount only).
  let order;
  try {
    order = await createRazorpayOrder({
      keyId,
      secret,
      amountPaise: pricing.finalPaise,
      receipt: `pass_${user.id.slice(0, 8)}_${Date.now()}`,
      notes: { plan_id: planId, user_id: user.id },
    });
  } catch (err) {
    return sendJson(res, 502, { ok: false, error: 'razorpay_order_failed', detail: err?.detail || '' });
  }

  const { error } = await service.from('payments').insert({
    user_id: user.id,
    plan_id: planId,
    original_amount_paise: pricing.originalPaise,
    discount_paise: pricing.discountPaise,
    final_amount_paise: pricing.finalPaise,
    coupon_code: resolved?.valid ? resolved.code : null,
    affiliate_id: resolved?.valid ? resolved.affiliateId : null,
    referral_code: resolved?.valid ? resolved.referralCode : null,
    razorpay_order_id: order.id,
    status: 'created',
  });
  if (error) {
    return sendJson(res, 500, { ok: false, error: 'payment_record_failed' });
  }

  return sendJson(res, 200, {
    ok: true,
    order_id: order.id,
    amount: pricing.finalPaise,
    currency: 'INR',
    plan_id: planId,
    originalPaise: pricing.originalPaise,
    discountPaise: pricing.discountPaise,
    discountRupees: pricing.discountRupees,
    finalPaise: pricing.finalPaise,
    finalAmountRupees: pricing.finalPaise / 100,
    pricing: {
      base: pricing.originalPaise / 100,
      discount: pricing.discountPaise / 100,
      final: pricing.finalPaise / 100,
    },
  });
}
