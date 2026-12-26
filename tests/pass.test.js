/**
 * RankVolt freemium entitlement matrix (node:test).
 * Explicit is_free wins; stable legacy fallback never uses array position;
 * free_beta is checkout compatibility, not a paid-content entitlement.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeMode, isContentFree, isTestFree, getExamMockAccess, canAccessTest,
  optionalFreeFlag, optionalFreeFlagForRecord, getStableBlockNumber,
  planMonths, planEndDate, subscriptionState, resolveAccess, mergePassSettings,
} from '../src/core/pass.js';

const NOW = Date.parse('2026-12-21T00:00:00Z');
const activeSub = { plan: 'pass_3m', status: 'active', ends_at: '2027-02-21T00:00:00.000Z' };
const expiredSub = { plan: 'pass_3m', status: 'active', ends_at: '2026-11-01T00:00:00.000Z' };
const proTest = { is_free: false, content_type: 'block', block_number: 3 };
const freeBlock1 = { is_free: true, content_type: 'block', block_number: 1, chapter_number: 1 };
const freeFlagged = { is_free: true, content_type: 'mock_full' };

test('mode normalization keeps compatibility values without granting access', () => {
  assert.equal(normalizeMode('beta'), 'free_beta');
  assert.equal(normalizeMode('free'), 'free_beta');
  assert.equal(normalizeMode(''), 'free_beta');
  assert.equal(normalizeMode(undefined), 'free_beta');
  assert.equal(normalizeMode('MANUAL_UPI'), 'manual_upi');
  assert.equal(normalizeMode('razorpay'), 'razorpay');
  assert.equal(normalizeMode('nonsense'), 'free_beta');
});

test('isContentFree: explicit flag wins over every fallback', () => {
  assert.equal(isContentFree(freeFlagged), true);
  assert.equal(isContentFree(freeBlock1), true);
  assert.equal(isContentFree(proTest), false);
  assert.equal(isContentFree({ is_free: false }), false);
  assert.equal(isContentFree(null), false);
  assert.equal(isContentFree({ content_type: 'block', block_number: '1', chapter_number: 1 }), true);
  assert.equal(isContentFree({ content_type: 'block', block_number: 1, chapter_number: 6 }), false);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: 1 }), true);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: 2 }), false);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: 1, is_free: false }), false);
  assert.equal(isContentFree({ content_type: 'pyq_full', starter_paper: true }), true);
  assert.equal(isContentFree({ content_type: 'pyq_subject', title: 'PYQ 1' }), false);
  assert.equal(isContentFree({ content_type: 'deck', deck_number: 2 }), true);
  assert.equal(isContentFree({ content_type: 'deck', deck_number: 3 }), false);
  assert.equal(isContentFree({ content_type: 'note', chapter_number: 5, sections: [] }), true);
  assert.equal(isContentFree({ content_type: 'note', chapter_number: 6, sections: [] }), false);
});

test('index-like metadata never supplies free access without a stable number', () => {
  assert.equal(isContentFree({ content_type: 'note', chapter_index: 0, sections: [] }), false);
  assert.equal(isContentFree({ content_type: 'note', chapterIndex: 0, sections: [] }), false);
  assert.equal(isContentFree({ content_type: 'deck', deck_index: 0, cards: [] }), false);
  assert.equal(isContentFree({ content_type: 'deck', itemNumber: 1, cards: [] }), false);
  assert.equal(isContentFree({ content_type: 'deck', item_number: 1, cards: [] }), false);
  assert.equal(isContentFree({ content_type: 'mock_full', itemNumber: 1 }), false);
  assert.equal(isContentFree({ content_type: 'pyq_full', item_number: 1 }), false);
  assert.equal(isContentFree({ content_type: 'block', block_number: 1, chapter_index: 0 }), false);
  assert.equal(isContentFree({ content_type: 'note', chapter_number: 1, chapter_index: 8, sections: [] }), true);
  assert.equal(isContentFree({ content_type: 'note', chapter_number: true, sections: [] }), false);
  assert.equal(isContentFree({ content_type: 'deck', deck_number: true, cards: [] }), false);
  assert.equal(isContentFree({ content_type: 'block', block_number: true, chapter_number: 1 }), false);
});

test('row provenance wins over derived access context', () => {
  assert.equal(isContentFree(
    { type: 'note', chapter_number: 1, sections: [] },
    { contentType: 'mock_full' },
  ), true);
  assert.equal(isContentFree(
    { type: 'mock_full', mock_number: 1 },
    { contentType: 'note' },
  ), true);
  assert.equal(isContentFree(
    { content_type: 'note', chapter_number: 6, sections: [] },
    { chapterNumber: 1 },
  ), false);
  assert.equal(isContentFree(
    { content_type: 'block', chapter_number: 1, block_number: 2 },
    { blockNumber: 1 },
  ), false);
  assert.equal(isContentFree(
    { content_type: 'mock_full', mock_number: 2 },
    { mock_number: 1 },
  ), false);
  assert.equal(isContentFree(
    { content_type: 'block', block_number: 1, chapter_number: 1 },
    { contentType: 'note', chapterNumber: 6 },
  ), true);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: true, slug: 'afcat-mock-1' }, { mock_number: 1 }), false);
  assert.equal(isContentFree({ content_type: 'deck', deck_number: 'bad', slug: 'deck-1', cards: [] }), false);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: 1, is_free: 'true' }), false);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: 1, is_free: null }), false);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: 1, is_free: '' }), false);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: 1, is_free: null, isFree: true }), false);
  assert.equal(isContentFree({ content_type: 'note', chapter_number: 1, chapterNumber: 6, sections: [] }), false);
  assert.equal(isContentFree({ content_type: 'note', chapter_no: true, chapterNo: 1, sections: [] }), false);
  assert.equal(isContentFree({ content_type: 'deck', deck_number: 1, deckNumber: 3, cards: [] }), false);
  assert.equal(isContentFree({ content_type: 'mock_full', mock_number: 1, is_free: true, isFree: false }), false);
  assert.equal(isContentFree({ content_type: 'mock_full' }, { mock_number: 1, paper_number: 2 }), false);
});

test('full-paper fallback uses stable numbers and never title, slug, or ID ordinals', () => {
  assert.equal(isTestFree({ content_type: 'mock_full', mock_number: 1 }), true);
  assert.equal(isTestFree({ content_type: 'mock_full', mock_number: 1, is_free: null }), false);
  assert.equal(isTestFree({ content_type: 'mock_full', mock_number: 2, is_free: null }), false);
  assert.equal(isTestFree({ content_type: 'pyq_full', paper_number: 1 }), true);
  assert.equal(isTestFree({ content_type: 'pyq_full', paper_number: 1, is_free: null }), false);
  assert.equal(isTestFree({ content_type: 'mock_full', slug: 'afcat-full-mock-1', is_free: null }), false);
  assert.equal(isTestFree({ content_type: 'mock_full', title: 'Full Mock 1', is_free: null }), false);
  assert.equal(isTestFree({ content_type: 'mock_full', id: 'afcat-mock-1', is_free: null }), false);
  assert.equal(isTestFree({ content_type: 'pyq_full', slug: 'icg-cgcat-official-model-paper', is_free: null }), false);
  assert.equal(isTestFree({ content_type: 'mock_full', mock_number: 1, is_free: false }), false);
});

test('resolveAccess gating matrix: free/Pass/owner, never beta bypass', () => {
  assert.deepEqual(resolveAccess({ mode: 'free_beta', test: proTest, nowMs: NOW }), { unlocked: false, reason: 'locked' });
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', test: proTest, nowMs: NOW }), { unlocked: false, reason: 'locked' });
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', test: freeBlock1, nowMs: NOW }), { unlocked: true, reason: 'free' });
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', test: freeFlagged, nowMs: NOW }), { unlocked: true, reason: 'free' });
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', test: proTest, subscription: activeSub, nowMs: NOW }), { unlocked: true, reason: 'pass' });
  assert.deepEqual(resolveAccess({ mode: 'razorpay', test: proTest, hasPass: true, nowMs: NOW }), { unlocked: true, reason: 'pass' });
  assert.equal(resolveAccess({ mode: 'manual_upi', test: proTest, subscription: expiredSub, nowMs: NOW }).unlocked, false);
  assert.equal(resolveAccess({ mode: 'razorpay', test: proTest, subscription: { ...activeSub, status: 'revoked' }, nowMs: NOW }).unlocked, false);
  assert.equal(resolveAccess({ mode: 'manual_upi', test: { ...proTest, is_published: false }, subscription: activeSub, nowMs: NOW }).unlocked, false);
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', isOwner: true, test: { ...proTest, is_published: false }, nowMs: NOW }), { unlocked: true, reason: 'owner' });
  assert.deepEqual(resolveAccess({ mode: 'manual_upi', isOwner: true, test: proTest, nowMs: NOW }), { unlocked: true, reason: 'owner' });
  assert.deepEqual(resolveAccess({ mode: 'razorpay', isOwner: true, test: proTest, nowMs: NOW }), { unlocked: true, reason: 'owner' });
  assert.equal(canAccessTest(proTest, activeSub, { nowMs: NOW }), true);
  assert.equal(canAccessTest(proTest, null, { nowMs: NOW }), false);
});

test('exam access counts use real full papers and exclude drafts', () => {
  const rows = [
    { content_type: 'mock_full', slug: 'afcat-full-mock-1', is_free: true },
    { content_type: 'mock_full', slug: 'afcat-full-mock-2', is_free: false },
    { content_type: 'pyq_full', slug: 'icg-cgcat-official-model-paper', is_free: true },
    { content_type: 'pyq_full', slug: 'icg-cgcat-paper-2', is_free: false },
    { content_type: 'mock_full', slug: 'draft-mock-1', is_free: true, is_published: false },
  ];
  assert.deepEqual(getExamMockAccess(rows), {
    mock: { total: 2, free: 1, locked: 1 },
    pyq: { total: 2, free: 1, locked: 1 },
    total: 4,
    free: 2,
    locked: 2,
  });
});

test('resolveAccess forwards stable chapter/block context', () => {
  const starter = { content_type: 'block', block_number: 1 };
  assert.equal(resolveAccess({ mode: 'manual_upi', test: starter, context: { contentType: 'block', chapterNumber: 2 }, nowMs: NOW }).unlocked, true);
  assert.equal(resolveAccess({ mode: 'manual_upi', test: starter, context: { contentType: 'block', chapterNumber: 6 }, nowMs: NOW }).unlocked, false);
});

test('save metadata preserves an explicit free flag and omits an absent one', () => {
  assert.deepEqual(optionalFreeFlag(true), { is_free: true });
  assert.deepEqual(optionalFreeFlag(false), { is_free: false });
  assert.deepEqual(optionalFreeFlag(undefined), {});
  assert.deepEqual(optionalFreeFlag('true'), {});
});

test('record persistence canonicalizes flags and never invents block provenance', () => {
  assert.deepEqual(optionalFreeFlagForRecord({ is_free: true, isFree: true }), { is_free: true });
  assert.deepEqual(optionalFreeFlagForRecord({ is_free: true, isFree: false }), { is_free: false });
  assert.deepEqual(optionalFreeFlagForRecord({ is_free: 'true' }), { is_free: false });
  assert.deepEqual(optionalFreeFlagForRecord({ is_free: null }), { is_free: false });
  assert.deepEqual(optionalFreeFlagForRecord({ is_free: undefined }), {});
  assert.deepEqual(optionalFreeFlagForRecord({ itemNumber: 1 }), {});
  assert.equal(getStableBlockNumber({ id: 'paper-set-1', slug: 'paper-set-1' }), null);
  assert.equal(getStableBlockNumber({ block_number: 1, set_number: 1 }), 1);
  assert.equal(getStableBlockNumber({ block_number: 1, set_number: 2 }), null);
});

test('subscriptionState: none/active/expired/revoked with daysLeft', () => {
  assert.equal(subscriptionState(null, NOW).status, 'none');
  const act = subscriptionState(activeSub, NOW);
  assert.equal(act.status, 'active');
  assert.ok(act.daysLeft >= 60 && act.daysLeft <= 63, `daysLeft=${act.daysLeft}`);
  assert.equal(subscriptionState(expiredSub, NOW).status, 'expired');
  assert.equal(subscriptionState({ ...activeSub, status: 'revoked' }, NOW).status, 'revoked');
  assert.equal(subscriptionState({ status: 'active' }, NOW).status, 'none');
  assert.equal(subscriptionState({ ...activeSub, status: 'pending' }, NOW).status, 'none');
  assert.equal(subscriptionState({ ...activeSub, status: 'failed' }, NOW).status, 'none');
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
