/**
 * POST /api/razorpay/validate-code
 * Body: { code, plan_id } — plan_id ∈ { pass_3m, pass_1y }
 *
 * Authoritative server-side coupon preview. Authenticated when a Supabase
 * JWT is present (enables self-referral blocking); anonymous previews are
 * allowed for pricing display but order creation still requires login.
 *
 * Validation: code must exist as an ACTIVE partner code or a student
 * referral code, must not be expired, must not exceed its usage limit,
 * must be eligible for the requested plan, and the buyer must not be the
 * code owner (checked by user id AND by email).
 *
 * Response (rupees + paise): { valid, type?, code?, reason?, label?,
 * discountRupees, discountPaise, originalPaise, finalPaise,
 * finalAmountRupees, pricing: { base, discount, final } }
 */
import {
  PLANS,
  computeFinalPaise,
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

  const { keyId } = razorpayConfig();
  const service = getServiceClient();
  if (!service) return sendNotConfigured(res, ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']);
  if (!keyId) return sendNotConfigured(res, ['RAZORPAY_KEY_ID']);

  const body = parseJsonBody(req);
  const planId = String(body.plan_id || body.planId || 'pass_3m');
  const plan = PLANS[planId];
  if (!plan) return sendJson(res, 400, { ok: false, valid: false, error: 'invalid_plan' });

  const user = await getAuthedUser(req).catch(() => null);
  let buyerEmail = user?.email || '';
  if (user) {
    const { data: prof } = await service.from('profiles').select('email').eq('id', user.id).maybeSingle();
    if (prof?.email) buyerEmail = prof.email;
  }

  const r = await resolveCodePricing(service, {
    code: body.code,
    planId,
    buyerUserId: user?.id || null,
    buyerEmail,
  });

  if (!r.valid) {
    const { discountPaise, finalPaise } = computeFinalPaise(plan.amountPaise, 0);
    return sendJson(res, 200, {
      ok: true,
      valid: false,
      reason: r.reason || 'invalid_code',
      originalPaise: plan.amountPaise,
      originalAmountRupees: plan.amountPaise / 100,
      discountPaise,
      discountRupees: 0,
      finalPaise,
      finalAmountRupees: finalPaise / 100,
      pricing: { base: plan.amountPaise / 100, discount: 0, final: finalPaise / 100 },
    });
  }

  return sendJson(res, 200, {
    ok: true,
    valid: true,
    type: r.type,
    code: r.code,
    label: r.label,
    planId,
    originalPaise: r.originalPaise,
    originalAmountRupees: r.originalPaise / 100,
    discountPaise: r.discountPaise,
    discountRupees: r.discountRupees,
    finalPaise: r.finalPaise,
    finalAmountRupees: r.finalPaise / 100,
    pricing: { base: r.originalPaise / 100, discount: r.discountRupees, final: r.finalPaise / 100 },
  });
}
