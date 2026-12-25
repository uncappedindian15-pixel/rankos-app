/**
 * RankVolt — Pass display + Razorpay branding helpers (node:test).
 * Locks: DD MMM YYYY validity copy, days-left math, plan descriptions,
 * absolute brand-icon URL, and prefill rules (contact ONLY for a real phone).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PASS_BRAND,
  estimatedPassEnd,
  formatPassDate,
  isCheckoutHash,
  normalizeContact,
  passDaysLeft,
  passExpirySummary,
  passPlanDetails,
  resolveCheckoutPrefill,
  resolveRazorpayImage,
} from '../src/core/passDisplay.js';

const NOW = Date.parse('2026-12-25T06:00:00Z');

test('formatPassDate: exact `DD MMM YYYY` validity copy', () => {
  assert.equal(formatPassDate('2027-03-25T06:00:00Z'), '25 Mar 2027');
  assert.equal(formatPassDate('2027-01-05T06:00:00Z'), '05 Jan 2027');
  assert.equal(formatPassDate(''), '');
  assert.equal(formatPassDate('not-a-date'), '');
  assert.equal(formatPassDate(null), '');
});

test('passDaysLeft: ceil, never negative', () => {
  assert.equal(passDaysLeft('2027-03-25T06:00:00Z', NOW), 90);
  assert.equal(passDaysLeft('2026-12-26T06:00:00Z', NOW), 1);
  assert.equal(passDaysLeft('2026-12-25T00:00:00Z', NOW), 0);
  assert.equal(passDaysLeft('2026-01-01T00:00:00Z', NOW), 0);
  assert.equal(passDaysLeft(null, NOW), 0);
});

test('passExpirySummary: paywall banner + header badge copy', () => {
  const summary = passExpirySummary('2027-03-25T06:00:00Z', NOW);
  assert.equal(summary.daysLeft, 90);
  assert.equal(summary.daysLeftLabel, '90 days left');
  assert.equal(summary.bannerLabel, 'Active Pass • 90 days left • Valid till 25 Mar 2027');
  assert.equal(summary.headerLabel, 'Active till 25 Mar 2027');
  assert.equal(summary.statusLabel, 'Valid till 25 Mar 2027');
  // A single remaining day reads cleanly, never "1 days".
  assert.equal(passExpirySummary('2026-12-26T06:00:00Z', NOW).daysLeftLabel, '1 day left');
  // Missing dates degrade honestly.
  assert.equal(passExpirySummary(null, NOW).headerLabel, 'Pass Active');
});

test('plan details carry the Razorpay description + day counts', () => {
  assert.equal(passPlanDetails('pass_3m').checkoutDescription, '3-Month RankVolt Pass (90 Days)');
  assert.equal(passPlanDetails('pass_1y').checkoutDescription, '1-Year RankVolt Pass (365 Days)');
  assert.equal(passPlanDetails('unknown-plan').planId, 'pass_3m');
  assert.equal(passDaysLeft(estimatedPassEnd('pass_3m', NOW), NOW), 90);
  assert.equal(passDaysLeft(estimatedPassEnd('pass_1y', NOW), NOW), 365);
});

test('branding: Dark Navy theme + absolute HTTPS icon in /public', () => {
  assert.equal(PASS_BRAND.name, 'RankVolt');
  assert.equal(PASS_BRAND.themeColor, '#0B1221');
  assert.equal(resolveRazorpayImage('https://rankvolt.vercel.app'), 'https://rankvolt.vercel.app/pwa-192x192.png');
  assert.equal(resolveRazorpayImage('https://rankvolt.vercel.app/'), 'https://rankvolt.vercel.app/pwa-192x192.png');
  // Origin missing (SSR/test) → still an absolute HTTPS URL, never a blank pill.
  assert.match(resolveRazorpayImage(''), /^https:\/\/.+\/pwa-192x192\.png$/);
});

test('prefill: name + email from the Supabase user, no invented phone', () => {
  const googleUser = {
    email: 'aarav@example.com',
    user_metadata: { full_name: 'Aarav Sharma' },
  };
  assert.deepEqual(resolveCheckoutPrefill(googleUser), {
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
  });
  // Explicit buyer name/email win over metadata.
  assert.deepEqual(
    resolveCheckoutPrefill({ ...googleUser, displayName: 'Aarav S.' }),
    { name: 'Aarav S.', email: 'aarav@example.com' }
  );
  // No phone → contact is absent (never an empty or dummy value).
  const noPhone = resolveCheckoutPrefill({ email: 'x@y.com' });
  assert.equal('contact' in noPhone, false);
});

test('prefill: contact only for a real saved phone number', () => {
  assert.deepEqual(
    resolveCheckoutPrefill({ email: 'a@b.com', displayName: 'A', phone: '+91 98765 43210' }),
    { name: 'A', email: 'a@b.com', contact: '+919876543210' }
  );
  assert.equal(normalizeContact('0000000000'), '');
  assert.equal(normalizeContact('1234567890'), '');
  assert.equal(normalizeContact('12345'), '');
  assert.equal(normalizeContact(''), '');
  assert.equal(normalizeContact('9876543210'), '9876543210');
});

test('isCheckoutHash: only the shell hardware-back hashes are stripped', () => {
  assert.equal(isCheckoutHash('#r1'), true);
  assert.equal(isCheckoutHash('#r12'), true);
  assert.equal(isCheckoutHash('#r'), false);
  assert.equal(isCheckoutHash('#access_token=abc'), false);
  assert.equal(isCheckoutHash(''), false);
});
