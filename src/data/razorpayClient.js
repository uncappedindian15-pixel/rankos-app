/**
 * RankVolt — Razorpay Checkout client (browser side).
 *
 * Flow: server creates the order (server-authoritative price, ₹1 floor)
 * → checkout.js opens with ONLY the public key id → on success the
 * server verifies the signature and fulfills. No secret ever reaches the
 * browser; VITE_RAZORPAY_KEY_ID is the only Razorpay value exposed.
 *
 * The webhook (payment.captured) fulfills independently, so if the
 * browser closes mid-flow the Pass still activates server-side.
 */
import { getSupabase } from '../lib/supabase.ts';

const PLANS = {
  pass_3m: { label: '3-Month RankVolt Pass (90 Days)', months: 3 },
  pass_1y: { label: '1-Year RankVolt Pass (365 Days)', months: 12 },
};

const RANKVOLT_CHECKOUT_ICON = 'https://rankvolt.in/pwa-192x192.png';

/** Cleanly remove leftover #r1 / #r2 hash entries without reloading the page. */
function clearRazorpayHash() {
  if (typeof window === 'undefined') return;
  const hash = window.location.hash || '';
  if (/^#r\d+$/i.test(hash)) {
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    } catch {
      // ignore history API errors in restricted environments
    }
  }
}

let checkoutPromise = null;

/** Load https://checkout.razorpay.com/v1/checkout.js on demand (once). */
export function loadRazorpayCheckout() {
  if (typeof window === 'undefined') return Promise.reject(new Error('browser_only'));
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (!checkoutPromise) {
    checkoutPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(window.Razorpay);
      script.onerror = () => {
        checkoutPromise = null;
        reject(new Error('checkout_load_failed'));
      };
      document.head.appendChild(script);
    });
  }
  return checkoutPromise;
}

async function authHeader() {
  try {
    const client = getSupabase();
    if (!client) return {};
    const { data } = await client.auth.getSession();
    const token = data?.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function postJson(path, payload, { withAuth = true, timeoutMs = 15000 } = {}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(withAuth ? await authHeader() : {}),
      },
      body: JSON.stringify(payload),
      ...(controller ? { signal: controller.signal } : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data?.error || `request_failed_${res.status}`);
      err.status = res.status;
      err.payload = data;
      throw err;
    }
    return data;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw Object.assign(new Error('timeout'), { code: 'timeout' });
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Server-side coupon preview: Base − Discount = Final Payable (paise). */
export function validateCodeOnServer({ code, planId }) {
  return postJson('/api/razorpay/validate-code', { code, plan_id: planId }, { withAuth: true });
}

/**
 * One-time Pass purchase.
 * planId: 'pass_3m' | 'pass_1y'; code: optional promo/referral code.
 * onVerifying: called while the server verifies the payment.
 * Resolves { ok:true, planId, proExpiresAt } or throws a coded Error
 * (user_cancelled | dismiss / payment_failed / not_configured / …).
 *
 * Amounts fed to checkout always come from the server order response —
 * never from client state (discount math lives on the server).
 */
export async function buyPassWithRazorpay({ planId, code = '', buyer = {}, onVerifying, onStage } = {}) {
  const plan = PLANS[planId];
  if (!plan) throw Object.assign(new Error('invalid_plan'), {});

  const keyId = (import.meta.env?.VITE_RAZORPAY_KEY_ID || '').trim();
  if (!keyId) throw Object.assign(new Error('not_configured'), { code: 'not_configured' });

  onStage?.('creating_order');

  // Run order creation and checkout.js preload in PARALLEL to cut cold wait time
  const [order, Razorpay] = await Promise.all([
    postJson('/api/razorpay/create-order', {
      plan_id: planId,
      code: code || undefined,
    }),
    loadRazorpayCheckout(),
  ]);
  if (!order?.order_id) throw Object.assign(new Error('order_failed'), { code: 'order_failed' });
  if (!Razorpay) throw Object.assign(new Error('checkout_load_failed'), { code: 'checkout_load_failed' });

  onStage?.('opening_checkout');

  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const prefill = {
      name: buyer.name || '',
      email: buyer.email || '',
    };
    const contact = typeof buyer.contact === 'string' ? buyer.contact.trim() : '';
    if (contact) {
      prefill.contact = contact;
    }

    const rzp = new Razorpay({
      key: keyId,
      amount: order.amount,
      currency: order.currency || 'INR',
      order_id: order.order_id,
      name: 'RankVolt',
      description: plan.label,
      image: RANKVOLT_CHECKOUT_ICON,
      prefill,
      theme: { color: '#0B1221' },
      handler: async (response) => {
        try {
          onVerifying?.(true);
          const verified = await postJson('/api/razorpay/verify', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (settled) return;
          settled = true;
          clearRazorpayHash();
          resolve({
            ok: true,
            planId,
            proExpiresAt: verified?.pro_expires_at || null,
            paymentId: response.razorpay_payment_id || '',
            orderId: response.razorpay_order_id || order.order_id || '',
          });
        } catch (err) {
          clearRazorpayHash();
          fail(Object.assign(new Error('verify_failed'), { code: 'verify_failed', cause: err }));
        } finally {
          onVerifying?.(false);
        }
      },
      modal: {
        ondismiss: () => {
          clearRazorpayHash();
          fail(Object.assign(new Error('user_cancelled'), { code: 'user_cancelled' }));
        },
      },
    });

    rzp.on('payment.failed', () => {
      clearRazorpayHash();
      fail(Object.assign(new Error('payment_failed'), { code: 'payment_failed' }));
    });

    rzp.open();
  });
}
