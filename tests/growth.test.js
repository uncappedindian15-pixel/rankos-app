import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  FREE_REFERRAL_DAYS_CAP,
  PARTNER_MIN_PAYOUT_INR,
  normalizeGrowthCode,
  computeDiscountedPrice,
  getPartnerTierInfo,
  isEligibleReferralQualificationTest,
  mergeEffectiveSubscription,
  buildReferralShareLinks,
  validateUpiId,
} from '../src/core/growth.js';
import { parseRankvoltRoute, buildRankvoltRoute } from '../src/services/router.js';

test('normalizeGrowthCode sanitizes and validates code bounds', () => {
  assert.equal(normalizeGrowthCode(' atc2026 '), 'ATC2026');
  assert.equal(normalizeGrowthCode('rv-7x9k2'), 'RV-7X9K2');
  assert.equal(normalizeGrowthCode('ab'), '');
  assert.equal(normalizeGrowthCode('A'.repeat(30)), '');
  assert.equal(normalizeGrowthCode(null), '');
});

test('computeDiscountedPrice applies discounts and clamps at zero', () => {
  assert.equal(computeDiscountedPrice(99, 10), 89);
  assert.equal(computeDiscountedPrice(249, 20), 229);
  assert.equal(computeDiscountedPrice(10, 50), 0);
  assert.equal(computeDiscountedPrice(99, -5), 99);
});

test('getPartnerTierInfo computes exact Base / Pro / Elite commission tiers', () => {
  const base0 = getPartnerTierInfo(0);
  assert.equal(base0.tier, 'base');
  assert.equal(base0.comm99, 20);
  assert.equal(base0.comm249, 55);
  assert.equal(base0.remainingForNext, 26);

  const base25 = getPartnerTierInfo(25);
  assert.equal(base25.tier, 'base');
  assert.equal(base25.remainingForNext, 1);

  const pro26 = getPartnerTierInfo(26);
  assert.equal(pro26.tier, 'pro');
  assert.equal(pro26.comm99, 25);
  assert.equal(pro26.comm249, 65);
  assert.equal(pro26.nextTier, 'Elite Partner');

  const pro100 = getPartnerTierInfo(100);
  assert.equal(pro100.tier, 'pro');

  const elite101 = getPartnerTierInfo(101);
  assert.equal(elite101.tier, 'elite');
  assert.equal(elite101.comm99, 30);
  assert.equal(elite101.comm249, 80);
  assert.equal(elite101.nextTier, null);
  assert.equal(elite101.progressPct, 100);
});

test('isEligibleReferralQualificationTest allows 20Q Chapter Blocks & PYQs and blocks custom drills', () => {
  assert.equal(isEligibleReferralQualificationTest({ content_type: 'block', total_questions: 20 }), true);
  assert.equal(isEligibleReferralQualificationTest({ content_type: 'pyq', total_questions: 100 }), true);
  assert.equal(isEligibleReferralQualificationTest({ category: 'pyq', questionCount: 50 }), true);
  assert.equal(isEligibleReferralQualificationTest({ isCustomTest: true, total_questions: 25 }), false);
  assert.equal(isEligibleReferralQualificationTest({ content_type: 'mock', total_questions: 5 }), false);
  assert.equal(isEligibleReferralQualificationTest(null), false);
});

test('mergeEffectiveSubscription activates Pro from profiles.pro_expires_at and keeps longest expiry', () => {
  const now = Date.parse('2026-12-22T00:00:00.000Z');
  const in3Days = '2026-12-25T00:00:00.000Z';
  const in90Days = '2027-03-22T00:00:00.000Z';
  const expired = '2026-12-01T00:00:00.000Z';

  const trialSub = mergeEffectiveSubscription(null, in3Days, now);
  assert.equal(trialSub.status, 'active');
  assert.equal(trialSub.ends_at, in3Days);

  const subWins = mergeEffectiveSubscription({ status: 'active', ends_at: in90Days, plan: 'pass_3m' }, in3Days, now);
  assert.equal(subWins.ends_at, in90Days);

  const rewardExtendsSub = mergeEffectiveSubscription({ status: 'active', ends_at: in3Days, plan: 'pass_3m' }, in90Days, now);
  assert.equal(rewardExtendsSub.ends_at, in90Days);

  const bothExpired = mergeEffectiveSubscription({ status: 'active', ends_at: expired }, expired, now);
  assert.equal(bothExpired.ends_at, expired);
});

test('buildReferralShareLinks constructs exact /?ref=CODE, WhatsApp, and Telegram share URLs', () => {
  const links = buildReferralShareLinks('https://rankvolt.vercel.app/', 'rv7x9k2');
  assert.equal(links.url, 'https://rankvolt.vercel.app/?ref=RV7X9K2');
  assert.match(links.whatsappUrl, /^https:\/\/wa\.me\/\?text=/);
  assert.match(links.whatsappUrl, /RV7X9K2/);
  assert.match(links.telegramUrl, /^https:\/\/t\.me\/share\/url\?url=/);
  const fallbackLinks = buildReferralShareLinks('', 'rv7x9k2');
  assert.equal(fallbackLinks.url, 'https://rankvolt.vercel.app/?ref=RV7X9K2');
  assert.equal(FREE_REFERRAL_DAYS_CAP, 60);
  assert.equal(PARTNER_MIN_PAYOUT_INR, 200);
});

test('validateUpiId validates realistic UPI handles and rejects malformed inputs', () => {
  assert.equal(validateUpiId('rankvolt@okhdfc').valid, true);
  assert.equal(validateUpiId('9876543210@ybl').valid, true);
  assert.equal(validateUpiId('').valid, false);
  assert.equal(validateUpiId('not-a-upi-id').valid, false);
  assert.equal(validateUpiId('bad space@upi').valid, false);
});

test('router parses and builds /refer and /partner routes cleanly', () => {
  assert.deepEqual(parseRankvoltRoute('/refer', ''), { name: 'refer' });
  assert.deepEqual(parseRankvoltRoute('/partner', ''), { name: 'partner' });
  assert.equal(buildRankvoltRoute({ specialView: 'refer' }), '/refer');
  assert.equal(buildRankvoltRoute({ specialView: 'partner' }), '/partner');
});

test('Phase 1 Dual Growth SQL migration enforces SECURITY DEFINER RPCs, RLS, and anti-abuse guards', () => {
  const sql = fs.readFileSync(path.resolve('supabase/migrations/20261222_dual_growth_system.sql'), 'utf8');
  assert.match(sql, /ALTER TABLE public\.student_referrals ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /ALTER TABLE public\.partners ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /ALTER TABLE public\.partner_conversions ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /ALTER TABLE public\.partner_payouts ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.track_partner_click/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.validate_promo_code/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.bind_referral_on_signup/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.qualify_student_referral_on_test_submit/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.admin_activate_pass_with_attribution/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.admin_settle_partner_payout/);
  assert.match(sql, /guard_profiles_sensitive_columns/);
  assert.match(sql, /guard_partners_self_update/);
  assert.match(sql, /student_already_converted/);
});
