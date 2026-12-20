import crypto from 'node:crypto';
import { z } from 'zod';
import { enforceRateLimit } from './_lib/rateLimit.js';
import { requireAdminDb, Timestamp } from './_lib/firebaseAdmin.js';
import { ApiError, methodGuard, parseInput, readRawBody, sendError, sendJson } from './_lib/http.js';

const webhookSchema = z.object({ event: z.string().min(1).max(100), payload: z.record(z.unknown()).optional() }).passthrough();

const PLANS = {
  sprint_3m: { durationDays: 90, amount: 19900 },
  annual_12m: { durationDays: 365, amount: 44900 }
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

function configuredCommissionPaise() {
  const value = Number(process.env.CREATOR_COMMISSION_PAISE || 0);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

function timestampMs(value) {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.seconds === 'number') return value.seconds * 1000;
  return Date.parse(value) || 0;
}

function safeEqualHex(left, right) {
  if (!left || !right) return false;
  const a = Buffer.from(String(left), 'utf8');
  const b = Buffer.from(String(right), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function extractNotes(payload) {
  const payment = payload?.payload?.payment?.entity || {};
  const order = payload?.payload?.order?.entity || {};
  return {
    payment,
    order,
    notes: { ...(order.notes || {}), ...(payment.notes || {}) }
  };
}

async function fetchOrderForNotes(orderId) {
  const keyId = String(process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!orderId || !keyId || !keySecret) return null;
  const response = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}` },
    signal: AbortSignal.timeout(8_000)
  });
  if (!response.ok) return null;
  return response.json().catch(() => null);
}

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (!methodGuard(req, res)) return;
  try {
    if (!(await enforceRateLimit(req, res, { name: 'razorpay-webhook', limit: 120, windowSeconds: 60 }))) return;
    const secret = String(process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
    if (!secret) throw new ApiError(503, 'WEBHOOK_NOT_CONFIGURED', 'Razorpay webhook secret is not configured yet.');
    const rawBody = await readRawBody(req, { maxBytes: 2 * 1024 * 1024 });
    const signature = req.headers['x-razorpay-signature'] || req.headers['X-Razorpay-Signature'];
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    if (!safeEqualHex(expected, signature)) throw new ApiError(401, 'INVALID_SIGNATURE', 'Webhook signature verification failed.');

    let payload;
    try {
      payload = JSON.parse(rawBody || '{}');
    } catch {
      throw new ApiError(400, 'INVALID_JSON', 'Webhook body is not valid JSON.');
    }
    payload = parseInput(webhookSchema, payload);
    if (payload.event !== 'payment.captured') {
      sendJson(res, 200, { ok: true, ignored: true, event: payload.event || null }, req);
      return;
    }

    const extracted = extractNotes(payload);
    const payment = extracted.payment;
    const order = extracted.order;
    const hasRequiredNotes = Boolean(extracted.notes.uid && extracted.notes.plan);
    const orderForNotes = hasRequiredNotes
      ? null
      : await fetchOrderForNotes(payment.order_id || order.id);
    const notes = { ...(orderForNotes?.notes || {}), ...extracted.notes };
    const uid = String(notes.uid || '').trim();
    const planId = String(notes.plan || '').trim();
    if (!uid || !PLANS[planId]) {
      throw new ApiError(400, 'INVALID_PAYMENT_METADATA', 'Captured payment is missing a valid RANKOS entitlement.');
    }
    const capturedAmount = Number(payment.amount || order.amount || 0);
    if (capturedAmount !== PLANS[planId].amount) {
      throw new ApiError(400, 'INVALID_PAYMENT_AMOUNT', 'Captured payment amount does not match the selected RANKOS pass.');
    }
    const paymentId = String(payment.id || order.id || payload.account_id || '').trim();
    if (!paymentId) throw new ApiError(400, 'MISSING_PAYMENT_ID', 'Captured payment has no id.');
    const db = requireAdminDb();
    const eventRef = db.collection('payment_events').doc(paymentId.replace(/[^a-zA-Z0-9._:-]/g, '_').slice(0, 220));
    const userRef = db.collection('users').doc(uid);
    const nowMs = Date.now();
    const now = Timestamp.fromMillis(nowMs);
    const referralCode = normalizeCreatorCode(notes.creatorCode);
    const creatorCode = referralCode && allowedCreatorCodes().has(referralCode) ? referralCode : null;

    const result = await db.runTransaction(async (transaction) => {
      const eventSnap = await transaction.get(eventRef);
      const userSnap = await transaction.get(userRef);
      if (eventSnap.exists) return { duplicate: true };
      const user = userSnap.exists ? userSnap.data() : {};
      const previousEntitlements = user.entitlements && typeof user.entitlements === 'object' ? user.entitlements : {};
      const previousExpiryMs = timestampMs(user.planExpiresAt || user.expiresAt);
      const expiresAt = Timestamp.fromMillis(Math.max(nowMs, previousExpiryMs) + PLANS[planId].durationDays * 86400000);
      const entitlement = {
        plan: planId,
        status: 'active',
        expiresAt,
        paymentId,
        updatedAt: now
      };
      transaction.set(eventRef, {
        event: payload.event,
        paymentId,
        orderId: payment.order_id || order.id || null,
        uid,
        plan: planId,
        creatorCode,
        amount: Number(payment.amount || order.amount || 0),
        processedAt: now
      }, { merge: false });
      transaction.set(userRef, {
        plan: planId,
        planExpiresAt: expiresAt,
        entitlements: {
          ...previousEntitlements,
          [planId]: entitlement,
          all: entitlement
        },
        updatedAt: now
      }, { merge: true });
      const commissionPaise = configuredCommissionPaise();
      if (creatorCode && commissionPaise > 0) {
        const commissionRef = db.collection('creator_commissions').doc(paymentId.replace(/[^a-zA-Z0-9._:-]/g, '_').slice(0, 220));
        transaction.set(commissionRef, {
          paymentId,
          uid,
          creatorCode,
          amount: Number(payment.amount || order.amount || 0),
          commissionPaise,
          createdAt: now
        }, { merge: false });
      }
      return { duplicate: false };
    });

    sendJson(res, 200, { ok: true, duplicate: result.duplicate, paymentId }, req);
  } catch (error) {
    sendError(res, error, req);
  }
}
