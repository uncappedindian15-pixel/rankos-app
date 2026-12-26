import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  formatInr,
  percentOf,
  computePartnerFunnel,
  getPartnerPlanLabel,
  buildPartnerShareLinks,
  getPartnerTierInfo,
  resolvePartnerAccess,
} from '../src/core/growth.js';

test('formatInr renders Indian grouping and optional compact units', () => {
  assert.equal(formatInr(0), '₹0');
  assert.equal(formatInr(99), '₹99');
  assert.equal(formatInr(1125), '₹1,125');
  assert.equal(formatInr('125000'), '₹1,25,000');
  assert.equal(formatInr(1250, { compact: true }), '₹1.3k');
  assert.equal(formatInr(250000, { compact: true }), '₹2.5L');
  assert.equal(formatInr(-50), '₹0');
  assert.equal(formatInr(null), '₹0');
});

test('percentOf never divides by zero and keeps one decimal', () => {
  assert.equal(percentOf(0, 0), 0);
  assert.equal(percentOf(5, 0), 0);
  assert.equal(percentOf(1, 3), 33.3);
  assert.equal(percentOf(68, 420), 16.2);
  assert.equal(percentOf(-2, 10), 0);
});

test('computePartnerFunnel turns raw partner counters into a real funnel', () => {
  const funnel = computePartnerFunnel({
    total_clicks: 420,
    total_signups: 68,
    total_sales: 30,
  });
  assert.equal(funnel.opens, 420);
  assert.equal(funnel.signups, 68);
  assert.equal(funnel.sales, 30);
  assert.equal(funnel.openToSignupPct, 16.2);
  assert.equal(funnel.signupToPassPct, 44.1);
  assert.equal(funnel.openToPassPct, 7.1);
  assert.equal(funnel.droppedBeforeSignup, 352);
  assert.equal(funnel.signupsWithoutPass, 38);

  const empty = computePartnerFunnel({});
  assert.deepEqual(empty, {
    opens: 0,
    signups: 0,
    sales: 0,
    openToSignupPct: 0,
    signupToPassPct: 0,
    openToPassPct: 0,
    droppedBeforeSignup: 0,
    signupsWithoutPass: 0,
  });
});

test('getPartnerPlanLabel names the exact Pass a student bought', () => {
  assert.equal(getPartnerPlanLabel('3m_99'), '3-Month Pass');
  assert.equal(getPartnerPlanLabel('1y_249'), '1-Year Pass');
  assert.equal(getPartnerPlanLabel('PASS_1Y'), '1-Year Pass');
  assert.equal(getPartnerPlanLabel('pass_3m'), '3-Month Pass');
  assert.equal(getPartnerPlanLabel(''), 'RankVolt Pass');
});

test('buildPartnerShareLinks builds a tracked link and promo kit with real discounts', () => {
  const kit = buildPartnerShareLinks('https://rankvolt.vercel.app/', 'shai20', {
    partnerName: 'Shailendra',
    discount99: 10,
    discount249: 20,
  });
  assert.equal(kit.url, 'https://rankvolt.vercel.app/?ref=SHAI20');
  assert.equal(kit.code, 'SHAI20');
  assert.match(kit.message, /Shailendra/);
  assert.match(kit.message, /SHAI20/);
  assert.match(kit.message, /3M Pass ₹10 off/);
  assert.match(kit.message, /1Y Pass ₹20 off/);
  assert.match(kit.message, /https:\/\/rankvolt\.vercel\.app\/\?ref=SHAI20/);
  assert.match(kit.whatsappUrl, /^https:\/\/wa\.me\/\?text=/);
  assert.match(kit.telegramUrl, /^https:\/\/t\.me\/share\/url\?url=https%3A%2F%2Frankvolt\.vercel\.app%2F%3Fref%3DSHAI20/);

  const noDiscount = buildPartnerShareLinks('https://rankvolt.vercel.app', 'SHAI20', {});
  assert.equal(noDiscount.message.includes('off'), false);
  assert.equal(noDiscount.url, 'https://rankvolt.vercel.app/?ref=SHAI20');
});

test('tier ladder stays the single source of commission truth in the UI', () => {
  const base = getPartnerTierInfo(0);
  const pro = getPartnerTierInfo(30);
  assert.equal(base.comm99, 20);
  assert.equal(base.comm249, 55);
  assert.equal(pro.comm99, 25);
  assert.equal(pro.comm249, 65);
});

test('partner studio migration adds open telemetry, access self-heal, and richer dashboard', () => {
  const sql = fs.readFileSync(
    path.resolve('supabase/migrations/20261226_030_partner_studio_analytics.sql'),
    'utf8',
  );

  // Link-open telemetry is deduped per visitor per day and locked down.
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.partner_link_opens/);
  assert.match(sql, /PRIMARY KEY \(partner_code, visitor_hash, opened_on\)/);
  assert.match(sql, /ALTER TABLE public\.partner_link_opens ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /REVOKE ALL ON public\.partner_link_opens FROM anon, authenticated, PUBLIC/);

  // track_partner_click keeps its BOOLEAN contract and ignores self clicks.
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.track_partner_click\(p_code TEXT\)\nRETURNS BOOLEAN/);
  assert.match(sql, /v_partner\.user_id = auth\.uid\(\)/);
  assert.match(sql, /INSERT INTO public\.partner_link_opens/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.track_partner_click\(TEXT\) TO anon, authenticated/);

  // Access probe is server truth and heals a stale profile role.
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.get_my_partner_status\(\)/);
  assert.match(sql, /SET role = 'partner'/);
  assert.match(sql, /WHERE id = v_uid\s+AND role = 'student'/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.get_my_partner_status\(\) TO authenticated/);

  // Dashboard answers: opens, unique visitors, which pass, how much money.
  for (const key of [
    'unique_visitors',
    'clicks_today',
    'clicks_7d',
    'clicks_30d',
    'total_signups',
    'signups_7d',
    'total_sales',
    'sales_99',
    'sales_249',
    'buyers',
    'pending_payout',
    'total_paid_out',
    'total_earned',
    'gross_revenue',
    'earned_99',
    'earned_249',
    'recent_signups',
    "'daily'",
  ]) {
    assert.match(sql, new RegExp(key.replace(/'/g, "'")), `dashboard payload is missing ${key}`);
  }

  // Admin summary exposes access role so the owner can see who is unlocked.
  assert.match(sql, /'access_role', pr\.role/);
  // Admin upsert reports the granted role and fails loudly for a missing profile.
  assert.match(sql, /'access_role', v_role/);
  assert.match(sql, /No profile found for this partner/);
});

test('partner access gate is invite-only: server truth beats a cached role', () => {
  assert.equal(resolvePartnerAccess({ is_partner: true, reason: 'ok' }, 'student').isPartner, true);
  assert.equal(resolvePartnerAccess({ is_partner: false, reason: 'not_partner' }, 'student').isPartner, false);
  // Stale cached partner role (demoted, wrong email, paused) never wins.
  assert.equal(resolvePartnerAccess({ is_partner: false, reason: 'not_partner' }, 'partner').isPartner, false);
  assert.equal(resolvePartnerAccess({ is_partner: false, reason: 'email_mismatch' }, 'partner').isPartner, false);
  const paused = resolvePartnerAccess({ is_partner: false, reason: 'paused', is_active: false }, 'partner');
  assert.equal(paused.isPartner, false);
  assert.equal(paused.paused, true);
  // Only while the probe has not answered at all.
  assert.equal(resolvePartnerAccess(null, 'partner').isPartner, true);
  assert.equal(resolvePartnerAccess(null, 'student').isPartner, false);
});

test('partner access migration locks the studio to an active row + matching email', () => {
  const sql = fs.readFileSync(
    path.resolve('supabase/migrations/20261226_050_partner_access_lock.sql'),
    'utf8',
  );

  // Login email is compared with the profile the partner row was saved for.
  assert.match(sql, /v_login_email := lower\(trim\(COALESCE\(/);
  assert.match(sql, /auth\.jwt\(\) ->> 'email'/);
  assert.match(sql, /'reason', 'email_mismatch'/);
  // A paused partner row closes the door again.
  assert.match(sql, /v_partner\.is_active IS NOT TRUE/);
  assert.match(sql, /'reason', 'paused'/);
  // Students still get a clean not_partner answer, never an error.
  assert.match(sql, /'reason', 'not_partner'/);
  // Only an active, matching partner gets the role self-heal, and the owner is
  // never rewritten.
  assert.match(sql, /IF NOT public\.is_admin\(\) AND COALESCE\(v_role, 'student'\) NOT IN \('partner', 'admin'\)/);
  assert.match(sql, /WHERE id = v_uid\s+AND role = 'student'/);
  // Kicked out of anon, executable for signed-in users only.
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.get_my_partner_status\(\) FROM anon/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.get_my_partner_status\(\) TO authenticated/);
});
