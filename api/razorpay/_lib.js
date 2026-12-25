/**
 * RankVolt — Razorpay one-time Pass payments (server helpers).
 *
 * Authoritative server-side plan prices (never trust client amounts):
 *   pass_3m  ₹99  (9900 paise)  · 90 days
 *   pass_1y  ₹249 (24900 paise) · 365 days
 * One-time payments only — no subscriptions / AutoPay anywhere.
 *
 * All DB writes go through the service_role client; user-facing reads in
 * the API layer verify the caller's Supabase JWT first. Env vars are read
 * per-request so a missing secret fails closed with 503, never open.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export const PLANS = {
  pass_3m: { amountPaise: 9900, days: 90, label: '3 Months' },
  pass_1y: { amountPaise: 24900, days: 365, label: '1 Year' },
};

/** Minimum payable amount on any order: ₹1 (100 paise). */
export const MIN_PAYABLE_PAISE = 100;

const PLAN_RANK = { pass_3m: 1, pass_1y: 2 };

export function normalizeCode(raw) {
  const clean = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  return clean.length >= 3 && clean.length <= 24 ? clean : '';
}

/**
 * Discount in rupees -> paise math with the ₹1 floor.
 * Discount can never push the payable amount below MIN_PAYABLE_PAISE.
 */
export function computeFinalPaise(originalPaise, discountRupees) {
  const original = Math.max(0, Math.round(Number(originalPaise) || 0));
  const offPaise = Math.max(0, Math.round(Number(discountRupees) || 0)) * 100;
  const discountPaise = Math.min(offPaise, Math.max(0, original - MIN_PAYABLE_PAISE));
  return { discountPaise, finalPaise: original - discountPaise };
}

export function hmacHex(secret, data) {
  return createHmac('sha256', String(secret)).update(String(data)).digest('hex');
}

function safeEqual(a, b) {
  try {
    const ba = Buffer.from(String(a ?? ''));
    const bb = Buffer.from(String(b ?? ''));
    if (ba.length !== bb.length || ba.length === 0) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

/** Razorpay checkout signature: HMAC_SHA256(order_id + "|" + payment_id, secret). */
export function verifyPaymentSignature({ secret, orderId, paymentId, signature }) {
  if (!secret || !orderId || !paymentId || !signature) return false;
  return safeEqual(hmacHex(secret, `${orderId}|${paymentId}`), signature);
}

/** Razorpay webhook signature: HMAC_SHA256(raw_body, webhook_secret). */
export function verifyWebhookSignature({ secret, rawBody, signature }) {
  if (!secret || !signature || rawBody == null) return false;
  return safeEqual(hmacHex(secret, rawBody), signature);
}

export function razorpayConfig() {
  return {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    secret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  };
}

function supabaseUrl() {
  return process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
}

/** Service-role client (bypasses RLS). Null when env is not configured. */
export function getServiceClient() {
  const url = supabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Verify the caller's Supabase JWT (Authorization: Bearer …). → user | null. */
export async function getAuthedUser(req) {
  const url = supabaseUrl();
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
  const header = req?.headers?.authorization || req?.headers?.Authorization || '';
  const token = String(header).startsWith('Bearer ') ? String(header).slice(7).trim() : '';
  if (!url || !anonKey || !token) return null;
  try {
    const client = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser(token);
    if (error || !data?.user) return null;
    return data.user;
  } catch {
    return null;
  }
}

/**
 * Resolve a coupon/referral code against ACTIVE affiliate partners and
 * student referral codes — mirrors validate_promo_code RPC semantics and
 * adds the Razorpay-side controls (expiry, usage limit, min plan,
 * email-based self-referral). Returns plan-specific paise pricing.
 * discountRupees is plan-specific (discount_99 for pass_3m, _249 for 1y).
 */
export async function resolveCodePricing(service, { code, planId, buyerUserId, buyerEmail }) {
  const plan = PLANS[planId];
  if (!plan) return { valid: false, reason: 'invalid_plan' };
  const clean = normalizeCode(code);
  if (!clean) return { valid: false, reason: 'invalid_format' };

  const base = { originalPaise: plan.amountPaise };

  const { data: partner } = await service
    .from('partners')
    .select('id,user_id,partner_name,partner_code,discount_99,discount_249,is_active,code_expires_at,max_uses,min_plan')
    .eq('partner_code', clean)
    .maybeSingle();

  if (partner) {
    if (!partner.is_active) return { valid: false, reason: 'inactive', ...base };
    if (partner.code_expires_at && new Date(partner.code_expires_at).getTime() <= Date.now()) {
      return { valid: false, reason: 'expired', ...base };
    }
    if (partner.min_plan && PLAN_RANK[planId] < (PLAN_RANK[partner.min_plan] || 0)) {
      return { valid: false, reason: 'plan_not_eligible', ...base };
    }
    if (buyerUserId && partner.user_id === buyerUserId) {
      return { valid: false, reason: 'self_code', ...base };
    }
    if (buyerEmail) {
      const { data: pe } = await service.from('profiles').select('email').eq('id', partner.user_id).maybeSingle();
      if (pe?.email && String(pe.email).trim().toLowerCase() === String(buyerEmail).trim().toLowerCase()) {
        return { valid: false, reason: 'self_code', ...base };
      }
    }
    if (partner.max_uses != null) {
      const { count } = await service
        .from('partner_conversions')
        .select('id', { count: 'exact', head: true })
        .eq('partner_id', partner.id);
      if ((count || 0) >= partner.max_uses) return { valid: false, reason: 'usage_limit', ...base };
    }
    const discountRupees = planId === 'pass_1y' ? (partner.discount_249 ?? 20) : (partner.discount_99 ?? 10);
    const { discountPaise, finalPaise } = computeFinalPaise(plan.amountPaise, discountRupees);
    return {
      valid: true,
      type: 'partner',
      code: clean,
      affiliateId: partner.id,
      referralCode: null,
      discountRupees,
      discountPaise,
      finalPaise,
      originalPaise: plan.amountPaise,
      label: `${partner.partner_name} Creator Code`,
    };
  }

  const { data: student } = await service
    .from('profiles')
    .select('id,email,referral_code')
    .eq('referral_code', clean)
    .maybeSingle();

  if (student) {
    const buyerEmailLower = buyerEmail ? String(buyerEmail).trim().toLowerCase() : '';
    const sameEmail = buyerEmailLower && student.email && String(student.email).trim().toLowerCase() === buyerEmailLower;
    if (student.id === buyerUserId || sameEmail) return { valid: false, reason: 'self_code', ...base };
    const discountRupees = planId === 'pass_1y' ? 20 : 10;
    const { discountPaise, finalPaise } = computeFinalPaise(plan.amountPaise, discountRupees);
    return {
      valid: true,
      type: 'student',
      code: clean,
      affiliateId: null,
      referralCode: clean,
      discountRupees,
      discountPaise,
      finalPaise,
      originalPaise: plan.amountPaise,
      label: 'Friend Referral Code',
    };
  }

  return { valid: false, reason: 'not_found', ...base };
}

/** The one idempotent unlock path (SQL RPC, service_role only). */
export async function fulfillPayment(service, { paymentId = '', orderId = '', amountPaise = null }) {
  const { data, error } = await service.rpc('fulfill_razorpay_payment', {
    p_razorpay_payment_id: String(paymentId || ''),
    p_razorpay_order_id: String(orderId || ''),
    p_amount_paise: amountPaise == null ? null : Math.round(Number(amountPaise) || 0),
  });
  if (error) throw error;
  return data && typeof data === 'object' ? data : { ok: false, reason: 'empty' };
}

/** Create a Razorpay order via the REST API (no SDK dependency server-side). */
export async function createRazorpayOrder({ keyId, secret, amountPaise, receipt, notes }) {
  const auth = Buffer.from(`${keyId}:${secret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
    body: JSON.stringify({ amount: Math.round(Number(amountPaise) || 0), currency: 'INR', receipt, notes }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.id) {
    const err = new Error(`Razorpay order creation failed (${res.status})`);
    err.status = res.status;
    err.detail = body?.error?.description || '';
    throw err;
  }
  return body;
}

/** Read the raw request body (required for webhook HMAC verification). */
export async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Parse a (possibly pre-parsed) JSON body defensively. */
export function parseJsonBody(req) {
  const body = req?.body;
  if (body && typeof body === 'object') return body;
  if (typeof body === 'string' && body.trim()) {
    try { return JSON.parse(body); } catch { return {}; }
  }
  return {};
}

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export function methodGuard(req, res) {
  if (req.method === 'POST') return true;
  sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
  return false;
}

/** 503 fail-closed response when server config is incomplete. */
export function sendNotConfigured(res, missing) {
  sendJson(res, 503, { ok: false, error: 'not_configured', missing });
}
