/**
 * Global `?ref=CODE` Link Attribution Utility (Phase 2).
 * - Parses `?ref=CODE` on app load.
 * - Persists `{ code, savedAt }` in localStorage with a strict 30-day TTL.
 * - Overwrites cleanly if a newer `?ref=` arrives.
 * - Fires `track_partner_click(code)` once per session via sessionStorage guard.
 * - Preserves OAuth callback query/hash params untouched.
 */
import { normalizeGrowthCode } from '../core/growth.js';
import { trackPartnerClick } from '../data/growthService.js';

export const REF_STORAGE_KEY = 'rankvolt_ref_attribution_v1';
const CLICK_SESSION_KEY = 'rankvolt_ref_clicked_codes_v1';
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function readStoredReferral(nowMs = Date.now()) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const code = normalizeGrowthCode(parsed?.code);
    const savedAt = Number(parsed?.savedAt) || 0;
    if (!code || !savedAt || (nowMs - savedAt) > TTL_MS) {
      window.localStorage.removeItem(REF_STORAGE_KEY);
      return null;
    }
    return { code, savedAt };
  } catch {
    return null;
  }
}

export function saveStoredReferral(rawCode, nowMs = Date.now()) {
  if (typeof window === 'undefined') return null;
  const code = normalizeGrowthCode(rawCode);
  if (!code) return null;
  const payload = { code, savedAt: nowMs };
  try {
    window.localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage blocked — return in-memory payload gracefully.
  }
  return payload;
}

export function clearStoredReferral() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function hasTrackedClickInSession(code) {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.sessionStorage.getItem(CLICK_SESSION_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) && list.includes(code);
  } catch {
    return false;
  }
}

function markClickTrackedInSession(code) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(CLICK_SESSION_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(list) ? Array.from(new Set([...list, code])) : [code];
    window.sessionStorage.setItem(CLICK_SESSION_KEY, JSON.stringify(next));
  } catch {
    // Ignore sessionStorage restrictions.
  }
}

function isOAuthUrl(href) {
  return /[?&#](code|access_token|refresh_token|error)=/.test(String(href || ''));
}

/**
 * Parse `?ref=CODE` (or `?code=CODE`) from the current URL, save with 30-day
 * TTL, track partner click once per session, and clean the params from the
 * address bar when safe. A `?code=` that belongs to an OAuth redirect is
 * never treated as a referral code.
 */
export function captureReferralAttributionFromUrl() {
  if (typeof window === 'undefined') return null;
  try {
    const url = new URL(window.location.href);
    const oauth = isOAuthUrl(window.location.href);
    const rawRef = url.searchParams.get('ref');
    const rawProviderCode = oauth ? null : url.searchParams.get('code');
    const code = normalizeGrowthCode(rawRef || rawProviderCode);

    if (code) {
      saveStoredReferral(code);

      if (!hasTrackedClickInSession(code)) {
        markClickTrackedInSession(code);
        void trackPartnerClick(code);
      }

      // Clean referral params when not in an active OAuth redirect URL.
      if (!oauth && typeof window.history?.replaceState === 'function') {
        url.searchParams.delete('ref');
        url.searchParams.delete('code');
        const nextUrl = `${url.pathname}${url.search ? url.search : ''}${url.hash || ''}`;
        window.history.replaceState(window.history.state, '', nextUrl || '/');
      }
      return code;
    }

    const existing = readStoredReferral();
    return existing?.code || null;
  } catch {
    return readStoredReferral()?.code || null;
  }
}
