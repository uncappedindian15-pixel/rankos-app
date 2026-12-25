/**
 * RankVolt — Razorpay server helpers (node:test).
 * Locks: ₹1 (100 paise) payable floor, paise invariant, timing-safe
 * HMAC verification for checkout signatures + webhooks, code normalization.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  MIN_PAYABLE_PAISE,
  PLANS,
  computeFinalPaise,
  hmacHex,
  normalizeCode,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../api/razorpay/_lib.js';

test('authoritative plans: pass_3m ₹99/90d, pass_1y ₹249/365d', () => {
  assert.equal(PLANS.pass_3m.amountPaise, 9900);
  assert.equal(PLANS.pass_3m.days, 90);
  assert.equal(PLANS.pass_1y.amountPaise, 24900);
  assert.equal(PLANS.pass_1y.days, 365);
});

test('computeFinalPaise: standard discounts keep the invariant', () => {
  assert.deepEqual(computeFinalPaise(9900, 10), { discountPaise: 1000, finalPaise: 8900 });
  assert.deepEqual(computeFinalPaise(24900, 20), { discountPaise: 2000, finalPaise: 22900 });
  assert.deepEqual(computeFinalPaise(9900, 0), { discountPaise: 0, finalPaise: 9900 });
});

test('computeFinalPaise: ₹1 floor — discount can never go below 100 paise', () => {
  const huge = computeFinalPaise(9900, 500);
  assert.equal(huge.finalPaise, MIN_PAYABLE_PAISE);
  assert.equal(huge.discountPaise, 9900 - MIN_PAYABLE_PAISE);
  const exact = computeFinalPaise(9900, 98);
  assert.equal(exact.finalPaise, 100);
  const negative = computeFinalPaise(9900, -50);
  assert.equal(negative.discountPaise, 0);
  assert.equal(negative.finalPaise, 9900);
});

test('computeFinalPaise invariant: original − discount = final (floored)', () => {
  for (const [orig, off] of [[9900, 10], [24900, 20], [9900, 999], [24900, 0], [9900, 98]]) {
    const { discountPaise, finalPaise } = computeFinalPaise(orig, off);
    assert.equal(orig - discountPaise, finalPaise);
    assert.ok(finalPaise >= MIN_PAYABLE_PAISE);
  }
});

test('verifyPaymentSignature: HMAC_SHA256(order|payment) timing-safe', () => {
  const secret = 'rzp_test_secret';
  const orderId = 'order_ABC123';
  const paymentId = 'pay_XYZ789';
  const sig = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  assert.equal(verifyPaymentSignature({ secret, orderId, paymentId, signature: sig }), true);
  assert.equal(verifyPaymentSignature({ secret: 'wrong', orderId, paymentId, signature: sig }), false);
  assert.equal(verifyPaymentSignature({ secret, orderId: 'order_OTHER', paymentId, signature: sig }), false);
  assert.equal(verifyPaymentSignature({ secret, orderId, paymentId, signature: 'deadbeef' }), false);
  assert.equal(verifyPaymentSignature({ secret: '', orderId, paymentId, signature: sig }), false);
  assert.equal(hmacHex(secret, `${orderId}|${paymentId}`), sig);
});

test('verifyWebhookSignature: HMAC over raw body', () => {
  const secret = 'whsec_test';
  const rawBody = '{"event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_1"}}}}';
  const sig = createHmac('sha256', secret).update(rawBody).digest('hex');
  assert.equal(verifyWebhookSignature({ secret, rawBody, signature: sig }), true);
  assert.equal(verifyWebhookSignature({ secret, rawBody: `${rawBody} `, signature: sig }), false);
  assert.equal(verifyWebhookSignature({ secret: 'no', rawBody, signature: sig }), false);
  assert.equal(verifyWebhookSignature({ secret, rawBody: null, signature: sig }), false);
});

test('normalizeCode: uppercase, strips noise, enforces 3–24 chars', () => {
  assert.equal(normalizeCode(' rv-99x '), 'RV-99X');
  assert.equal(normalizeCode('abc!!'), 'ABC');
  assert.equal(normalizeCode('ab'), '');
  assert.equal(normalizeCode('a b!'), '');
  assert.equal(normalizeCode('x'.repeat(25)), '');
  assert.equal(normalizeCode(''), '');
  assert.equal(normalizeCode(null), '');
  assert.equal(normalizeCode('CREATOR_2026'), 'CREATOR_2026');
});
