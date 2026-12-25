/**
 * POST /api/razorpay/webhook
 * Header: x-razorpay-signature (HMAC-SHA256 of the RAW body using
 * RAZORPAY_WEBHOOK_SECRET). No Supabase JWT here by design — Razorpay
 * calls this server-to-server; the signature is the authentication.
 *
 * Handles payment.captured through the SAME idempotent fulfillment RPC
 * as /api/razorpay/verify, so verify+webhook races never double-credit.
 * Always answers quickly and retries are safe (already_fulfilled no-op).
 */
import {
  fulfillPayment,
  getServiceClient,
  methodGuard,
  readRawBody,
  razorpayConfig,
  sendJson,
  sendNotConfigured,
  verifyWebhookSignature,
} from './_lib.js';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (!methodGuard(req, res)) return;

  const { webhookSecret } = razorpayConfig();
  const service = getServiceClient();
  if (!webhookSecret) return sendNotConfigured(res, ['RAZORPAY_WEBHOOK_SECRET']);
  if (!service) return sendNotConfigured(res, ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']);

  const rawBody = await readRawBody(req).catch(() => '');
  const signature = req.headers['x-razorpay-signature'] || req.headers['X-Razorpay-Signature'] || '';
  const valid = verifyWebhookSignature({ secret: webhookSecret, rawBody, signature });
  if (!valid) return sendJson(res, 400, { ok: false, error: 'invalid_signature' });

  let event;
  try {
    event = JSON.parse(rawBody || '{}');
  } catch {
    return sendJson(res, 400, { ok: false, error: 'invalid_json' });
  }

  const type = String(event?.event || '');
  if (type !== 'payment.captured') {
    return sendJson(res, 200, { ok: true, ignored: true });
  }

  const payment = event?.payload?.payment?.entity || {};
  const paymentId = String(payment.id || '');
  const orderId = String(payment.order_id || '');
  const amountPaise = payment.amount == null ? null : Math.round(Number(payment.amount) || 0);
  if (!paymentId && !orderId) return sendJson(res, 200, { ok: true, ignored: true });

  try {
    const result = await fulfillPayment(service, { paymentId, orderId, amountPaise });
    if (result?.ok === false) {
      // amount_mismatch / payment_failed etc. — acknowledge so Razorpay
      // does not spin in an endless retry loop for a terminal mismatch.
      return sendJson(res, 200, { ok: true, fulfilled: false, reason: result.reason || '' });
    }
    return sendJson(res, 200, { ok: true, fulfilled: true, already_fulfilled: !!result?.already_fulfilled });
  } catch {
    // Transient failure: 500 makes Razorpay retry the webhook later.
    return sendJson(res, 500, { ok: false, error: 'fulfillment_failed' });
  }
}
