/**
 * RankVolt — Pass display + checkout branding helpers (pure, node-tested).
 *
 * One place for:
 *  - Razorpay checkout modal copy/branding (name, plan description, brand icon,
 *    Dark Navy theme colour),
 *  - prefill resolution from the authenticated Supabase user (email + name
 *    always, contact ONLY when a real saved phone exists),
 *  - human-readable Pass validity (`DD MMM YYYY`, `90 days left`, one-line
 *    banners used by the paywall, TopBar PRO badge and Profile card),
 *  - leftover `#r1` / `#r2` hardware-back hash detection.
 *
 * No pricing, signature or RLS logic lives here.
 */

import { DEFAULT_APP_ORIGIN } from './growth.js';

export const PASS_BRAND = {
  name: 'RankVolt',
  /** Dark Navy — the app's primary ink / action colour (index.css `--rk-ink`). */
  themeColor: '#0B1221',
  gold: '#E6BE73',
  backdropColor: 'rgba(8, 12, 23, 0.86)',
  /** Existing square 192×192 PWA icon in /public — the logo pill never blanks. */
  iconPath: '/pwa-192x192.png',
};

export const PASS_PLAN_DETAILS = {
  pass_3m: {
    planId: 'pass_3m',
    label: '3-Month RankVolt Pass',
    checkoutDescription: '3-Month RankVolt Pass (90 Days)',
    shortName: '3 Months',
    months: 3,
    days: 90,
  },
  pass_1y: {
    planId: 'pass_1y',
    label: '1-Year RankVolt Pass',
    checkoutDescription: '1-Year RankVolt Pass (365 Days)',
    shortName: '1 Year',
    months: 12,
    days: 365,
  },
};

export function passPlanDetails(planId) {
  return PASS_PLAN_DETAILS[planId] || PASS_PLAN_DETAILS.pass_3m;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toMs(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  const raw = String(value || '').trim();
  if (!raw) return NaN;
  return Date.parse(raw);
}

/** `2027-03-25T…` → `25 Mar 2027` (empty string when the date is unusable). */
export function formatPassDate(value) {
  const ms = toMs(value);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Whole days remaining, rounded up, never negative. */
export function passDaysLeft(endsAt, nowMs = Date.now()) {
  const ms = toMs(endsAt);
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.ceil((ms - nowMs) / 86400000));
}

/**
 * Everything the UI needs to describe an active Pass:
 *  { validTill, daysLeft, daysLeftLabel, bannerLabel, headerLabel, statusLabel }
 */
export function passExpirySummary(endsAt, nowMs = Date.now()) {
  const validTill = formatPassDate(endsAt);
  const daysLeft = passDaysLeft(endsAt, nowMs);
  const daysLeftLabel = !validTill
    ? ''
    : daysLeft > 0
      ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`
      : 'Expires today';
  return {
    validTill,
    daysLeft,
    daysLeftLabel,
    // `Active Pass • 90 days left • Valid till 25 Mar 2027`
    bannerLabel: ['Active Pass', daysLeftLabel, validTill ? `Valid till ${validTill}` : '']
      .filter(Boolean)
      .join(' • '),
    // `Active till 25 Mar 2027` (TopBar / Profile PRO badge)
    headerLabel: validTill ? `Active till ${validTill}` : 'Pass Active',
    // `Valid till 25 Mar 2027` (confirmation card)
    statusLabel: validTill ? `Valid till ${validTill}` : 'Pass activated',
  };
}

/** Display fallback for validity when the server omits `pro_expires_at`. */
export function estimatedPassEnd(planId, nowMs = Date.now()) {
  const { days } = passPlanDetails(planId);
  return new Date(nowMs + days * 86400000).toISOString();
}

/** Absolute HTTPS URL for the Razorpay logo pill (never a blank relative path). */
export function resolveRazorpayImage(origin = '') {
  const base = String(origin || DEFAULT_APP_ORIGIN).trim().replace(/\/+$/, '');
  return `${base || DEFAULT_APP_ORIGIN}${PASS_BRAND.iconPath}`;
}

function firstText(...values) {
  for (const value of values) {
    const text = String(value ?? '').trim();
    if (text) return text;
  }
  return '';
}

/**
 * Keep a phone number only when it is a plausible real one.
 * Returns '' for blanks/placeholders — checkout must never receive a dummy
 * number that Razorpay would then lock into the payment.
 */
export function normalizeContact(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return '';
  const digits = text.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return '';
  // Reject obvious placeholders (0000000000, 1234567890, 9999999999…).
  if (/^(\d)\1+$/.test(digits)) return '';
  if (digits === '1234567890' || digits === '0123456789') return '';
  return text.startsWith('+') ? `+${digits}` : digits;
}

/**
 * Razorpay `prefill` built from the authenticated Supabase user.
 * Email + name always; `contact` only when the account has a real phone.
 */
export function resolveCheckoutPrefill(user = {}) {
  const meta = user?.user_metadata || user?.metadata || {};
  const name = firstText(
    user?.displayName,
    user?.full_name,
    user?.fullName,
    user?.name,
    meta.full_name,
    meta.name,
    [user?.firstName, user?.lastName].filter(Boolean).join(' ')
  );
  const email = firstText(user?.email, meta.email);
  const contact = normalizeContact(firstText(
    user?.phone,
    user?.phone_number,
    user?.phoneNumber,
    user?.mobile,
    user?.contact,
    meta.phone,
    meta.phone_number
  ));
  const prefill = {};
  if (name) prefill.name = name;
  if (email) prefill.email = email;
  if (contact) prefill.contact = contact;
  return prefill;
}

/** True for the hardware-back hashes the shell pushes (`#r1`, `#r2`, …). */
export function isCheckoutHash(hash) {
  return /^#r\d+$/.test(String(hash || ''));
}
