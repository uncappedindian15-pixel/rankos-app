import { z } from 'zod';
import { enforceRateLimit } from './_lib/rateLimit.js';
import { ApiError, cleanId, methodGuard, parseInput, readJson, requireObject, sendError, sendJson } from './_lib/http.js';
import { verifyAuth } from './_lib/firebaseAdmin.js';

const orderSchema = z.object({ plan: z.enum(['sprint_3m', 'annual_12m']), creatorCode: z.string().max(64).optional() }).strict();

const PLANS = {
  sprint_3m: { name: 'Exam Sprint · 3 Months', amount: 19900, durationDays: 90 },
  annual_12m: { name: 'Annual Pass · 12 Months', amount: 44900, durationDays: 365 }
};
function normalizeCreatorCode(value) {
  const code = String(value || '').trim().toUpperCase();
  return /^[A-Z0-9_-]{2,32}$/.test(code) ? code : null;
}

function allowedCreatorCodes() {
  return new Set(String(process.env.CREATOR_REFERRAL_CODES || '')
    .split(',')
    .map((value) => normalizeCreatorCode(value))
    .filter(Boolean));
}

export default async function handler(req, res) {
  if (!methodGuard(req, res)) return;
  try {
    if (!(await enforceRateLimit(req, res, { name: 'create-order', limit: 10, windowSeconds: 60 }))) return;
    const decodedToken = await verifyAuth(req);
    const body = parseInput(orderSchema, requireObject(await readJson(req)));
    const planId = cleanId(body.plan, 'plan');
    const plan = PLANS[planId];
    if (!plan) throw new ApiError(400, 'INVALID_PLAN', 'Choose a valid RANKOS pass.');
    const keyId = String(process.env.RAZORPAY_KEY_ID || '').trim();
    const keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keyId || !keySecret) {
      throw new ApiError(503, 'BILLING_NOT_CONFIGURED', 'Razorpay checkout will be available soon.');
    }

    const creatorCode = normalizeCreatorCode(body.creatorCode);
    const validCodes = allowedCreatorCodes();
    const validCreatorCode = creatorCode && validCodes.has(creatorCode) ? creatorCode : null;
    // Referral attribution never changes the advertised ₹199 / ₹449 prices.
    const amount = plan.amount;
    const receipt = `rk_${decodedToken.uid.slice(0, 12)}_${Date.now()}`.slice(0, 40);
    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        amount,
        currency: 'INR',
        receipt,
        notes: {
          uid: decodedToken.uid,
          plan: planId,
          creatorCode: validCreatorCode || ''
        }
      })
    });
    const payload = await razorpayResponse.json().catch(() => ({}));
    if (!razorpayResponse.ok || !payload.id) {
      console.error('[RANKOS API] Razorpay order creation failed:', razorpayResponse.status, payload?.error?.code || 'unknown');
      throw new ApiError(502, 'RAZORPAY_ORDER_FAILED', 'Could not create the secure payment order. Please retry.');
    }
    sendJson(res, 200, {
      ok: true,
      orderId: payload.id,
      amount,
      currency: 'INR',
      plan: planId,
      planName: plan.name,
      durationDays: plan.durationDays,
      keyId,
      creatorCode: validCreatorCode
    }, req);
  } catch (error) {
    sendError(res, error, req);
  }
}
