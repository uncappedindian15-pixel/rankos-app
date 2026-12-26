/**
 * RankVolt — Phase 4 Pass gating semantics (node:test).
 * Matrix: legacy beta never opens paid rows · explicit free content opens ·
 * active Pass opens · expired/revoked/pending locks · owner bypasses.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeMode, isContentFree, optionalFreeFlag, planMonths, planEndDate,
  subscriptionState, resolveAccess, mergePassSettings,
} from '../src/core/pass.js';

const NOW = Date.parse('2026-12-21T00:00:00Z');
const activeSub = { plan: 'pass_3m', status: 'active', ends_at: '2027-02-21T00:00:00.000Z' };
const expiredSub = { plan: 'pass_3m', status: 'active', ends_at: '2026-11-01T00:00:00.000Z' };
const proTest = { is_free: false, is_published: true, content_type: 'block', block_number: 3 };
const freeBlock1 = { is_free: true, is_published: true, content_type: 'block', block_number: 1, chapter_number: 1 };
const freeFlagged = { is_free: true, is_published: true, content_type: 'mock_full' };

test('mode normalization: beta aliases → free_beta, unknown → free_beta (safe default)', () => {
  assert.equal(normalizeMode('beta'), 'free_beta');
  assert.equal(normalizeMode('free'), 'free_beta');
  assert.equal(normalizeMode(''), 'free_beta');
  assert.equal(normalizeMode(undefined), 'free_beta');
  assert.equal(normalizeMode('MANUAL_UPI'), 'manual_upi');
  assert.equal(normalizeMode('razorpay'), 'razorpay');
  assert.equal(normalizeMode('nonsense'), 'free_beta');
});

test('isContentFree uses explicit flags and never starter inference', () => {
  assert.equal(isContentFree(freeFlagged), true);
  assert.equal(isContentFree(freeBlock1), true);
  assert.equal(isContentFree(proTest), false);
  assert.equal(isContentFree({ is_free: false, isFree: true }), false);
  assert.equal(isContentFree(null), false);
  assert.equal(isContentFree({ is_free: true, is_published: false }), false);
  assert.equal(isContentFree({ is_free: true, is_published: undefined }), false);
  assert.equal(isContentFree({ content_type: 'block', block_number: '1', chapter_number: 1 }), false);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: 1 }), false);
  assert.equal(isContentFree({ content_type: 'pyq_full', starter_paper: true }), false);
  assert.equal(isContentFree({ content_type: 'deck', deck_number: 2 }), false);
  assert.equal(isContentFree({ content_type: 'note', chapter_number: 5, sections: [] }), false);
});

test('resolveAccess gating matrix', () => {
  // Legacy free_beta is only a settings value; it never opens a paid row.
  assert.deepEqual(resolveAccess({ mode: 'free_beta', test: proTest, nowMs: NOW }), { unlocked: false, reason: 'locked' });
  // manual_upi + PRO + no pass → locked (clean paywall)
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', test: proTest, nowMs: NOW }), { unlocked: false, reason: 'locked' });
  // manual_upi + free content → open
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', test: freeBlock1, nowMs: NOW }), { unlocked: true, reason: 'free' });
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', test: freeFlagged, nowMs: NOW }), { unlocked: true, reason: 'free' });
  // manual_upi + active pass → open
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', test: proTest, subscription: activeSub, nowMs: NOW }), { unlocked: true, reason: 'pass' });
  // expired / revoked pass → locked again
  assert.equal(resolveAccess({ mode: 'manual_upi', test: proTest, subscription: expiredSub, nowMs: NOW }).unlocked, false);
  assert.equal(resolveAccess({ mode: 'razorpay', test: proTest, subscription: { ...activeSub, status: 'revoked' }, nowMs: NOW }).unlocked, false);
  // owner always bypasses, every mode
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', isOwner: true, test: proTest, nowMs: NOW }), { unlocked: true, reason: 'owner' });
  assert.deepEqual(resolveAccess({ mode: 'razorpay', isOwner: true, test: proTest, nowMs: NOW }), { unlocked: true, reason: 'owner' });
});

test('resolveAccess ignores chapter/paper context when the flag is missing', () => {
  const starter = { content_type: 'block', block_number: 1 };
  assert.equal(resolveAccess({
    mode: 'manual_upi', test: starter, context: { contentType: 'block', chapterNumber: 2 }, nowMs: NOW,
  }).unlocked, false);
  assert.equal(resolveAccess({
    mode: 'manual_upi', test: { ...starter, is_free: true, is_published: true }, context: { contentType: 'block', chapterNumber: 6 }, nowMs: NOW,
  }).unlocked, true);
});

test('save metadata preserves an explicit free flag and omits an absent one', () => {
  assert.deepEqual(optionalFreeFlag(true), { is_free: true });
  assert.deepEqual(optionalFreeFlag(false), { is_free: false });
  assert.deepEqual(optionalFreeFlag(undefined), {});
  assert.deepEqual(optionalFreeFlag('true'), {});
});

test('subscriptionState: none/active/expired/revoked with daysLeft', () => {
  assert.equal(subscriptionState(null, NOW).status, 'none');
  const act = subscriptionState(activeSub, NOW);
  assert.equal(act.status, 'active');
  assert.ok(act.daysLeft >= 60 && act.daysLeft <= 63, `daysLeft=${act.daysLeft}`);
  assert.equal(subscriptionState(expiredSub, NOW).status, 'expired');
  assert.equal(subscriptionState({ ...activeSub, status: 'revoked' }, NOW).status, 'revoked');
  assert.equal(subscriptionState({ status: 'active' }, NOW).status, 'none'); // no end date = no pass
  assert.equal(subscriptionState({ status: 'pending', ends_at: '2027-02-21T00:00:00.000Z' }, NOW).status, 'none');
  assert.equal(subscriptionState({ status: 'none', ends_at: '2027-02-21T00:00:00.000Z' }, NOW).status, 'none');
});

test('planEndDate: 3-month and 1-year calendar math', () => {
  assert.equal(planMonths('pass_3m'), 3);
  assert.equal(planMonths('pass_1y'), 12);
  assert.equal(planMonths('bogus'), 3);
  const three = planEndDate('pass_3m', '2026-12-21T00:00:00.000Z');
  assert.equal(three.slice(0, 10), '2027-03-21');
  const year = planEndDate('pass_1y', '2026-12-21T00:00:00.000Z');
  assert.equal(year.slice(0, 10), '2027-12-21');
  assert.equal(planEndDate('pass_3m', 'not-a-date'), null);
});

test('mergePassSettings: defaults 99/249, overrides win, junk rejected', () => {
  const base = { mode: 'beta', prices: { pass_3m: 99, pass_1y: 249 }, upiId: '', razorpayKeyId: '' };
  assert.deepEqual(mergePassSettings(base, null),
    { mode: 'free_beta', price3m: 99, price1y: 249, upiId: '', razorpayKeyId: '' });
  const merged = mergePassSettings(base, { mode: 'manual_upi', price3m: 129, price1y: 299, upiId: ' rankvolt@upi ' });
  assert.deepEqual(merged, { mode: 'manual_upi', price3m: 129, price1y: 299, upiId: 'rankvolt@upi', razorpayKeyId: '' });
  const junk = mergePassSettings(base, { price3m: -5, price1y: 'x' });
  assert.equal(junk.price3m, 99);
  assert.equal(junk.price1y, 249);
});
