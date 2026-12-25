/**
 * POST /api/razorpay/verify
 * Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 * Header: Authorization: Bearer <Supabase JWT>  (required)
 *
 * Verifies the checkout signature with HMAC-SHA256 (timing-safe compare)
 * over `razorpay_order_id|razorpay_payment_id` using RAZORPAY_KEY_SECRET,
 * and only then fulfills via the idempotent fulfill_razorpay_payment RPC.
 * Amount is re-checked server-side inside the RPC (invariant defense).
 */
import {
  fulfillPayment,
  getAuthedUser,
  getServiceClient,
  methodGuard,
  parseJsonBody,
  razorpayConfig,
  sendJson,
  sendNotConfigured,
  verifyPaymentSignature,
} from './_lib.js';

export default async function handler(req, res) {
  if (!methodGuard(req, res)) return;

  const { secret } = razorpayConfig();
  const service = getServiceClient();
  if (!secret) return sendNotConfigured(res, ['RAZORPAY_KEY_SECRET']);
  if (!service) return sendNotConfigured(res, ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']);

  const user = await getAuthedUser(req);
  if (!user) return sendJson(res, 401, { ok: false, error: 'unauthenticated' });

  const body = parseJsonBody(req);
  const orderId = String(body.razorpay_order_id || body.order_id || '');
  const paymentId = String(body.razorpay_payment_id || body.payment_id || '');
  const signature = String(body.razorpay_signature || body.signature || '');
  if (!orderId || !paymentId || !signature) {
    return sendJson(res, 400, { ok: false, error: 'missing_fields' });
  }

  const valid = verifyPaymentSignature({ secret, orderId, paymentId, signature });
  if (!valid) return sendJson(res, 400, { ok: false, error: 'invalid_signature' });

  // The order must belong to the signed-in buyer before fulfillment.
  const { data: row, error: lookupErr } = await service
    .from('payments')
    .select('user_id, final_amount_paise')
    .eq('razorpay_order_id', orderId)
    .maybeSingle();
  if (lookupErr || !row) return sendJson(res, 404, { ok: false, error: 'payment_not_found' });
  if (row.user_id !== user.id) return sendJson(res, 403, { ok: false, error: 'forbidden' });

  try {
    const result = await fulfillPayment(service, {
      paymentId,
      orderId,
      amountPaise: row.final_amount_paise,
    });
    if (result?.ok === false) {
      return sendJson(res, 400, { ok: false, error: 'fulfillment_failed', reason: result.reason || '' });
    }
    return sendJson(res, 200, {
      ok: true,
      pro_expires_at: result?.pro_expires_at || null,
      plan_id: result?.plan_id || null,
      already_fulfilled: !!result?.already_fulfilled,
    });
  } catch {
    return sendJson(res, 500, { ok: false, error: 'fulfillment_failed' });
  }
}
