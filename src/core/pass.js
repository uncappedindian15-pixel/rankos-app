/**
 * RankVolt Pass — gating semantics (Phase 4). Pure functions, node-tested.
 *
 * Modes remain configurable via `app_settings` for the existing payment UI.
 * They never grant content access by themselves:
 *  - free_beta   : legacy settings value; only explicitly Free rows stay open
 *  - manual_upi  : explicitly Free rows open; paid rows need an active Pass
 *  - razorpay    : same content rule; checkout remains unchanged
 * Owner (pushpendrasinghnitharwal@gmail.com) always bypasses.
 */

export const PASS_MODES = ['free_beta', 'manual_upi', 'razorpay'];

export function normalizeMode(mode) {
  const m = String(mode || '').trim().toLowerCase();
  if (m === 'beta' || m === 'free' || m === 'free_beta' || !m) return 'free_beta';
  if (m === 'manual_upi' || m === 'upi' || m === 'manual') return 'manual_upi';
  if (m === 'razorpay') return 'razorpay';
  return 'free_beta';
}

/** Only write an access flag when the caller actually supplied one. */
export function optionalFreeFlag(value) {
  return typeof value === 'boolean' ? { is_free: value } : {};
}

export function isContentFree(item) {
  if (!item || typeof item !== 'object' || item.is_published !== true) return false;
  // Never infer free access from a chapter, paper number, title, or array
  // position. `isFree` is only a frontend alias for an already normalized row;
  // an explicit database false always wins over a conflicting alias.
  if (typeof item.is_free === 'boolean') return item.is_free;
  if (item.is_free === undefined && typeof item.isFree === 'boolean') return item.isFree;
  return false;
}

export function planMonths(plan) {
  return plan === 'pass_1y' ? 12 : 3;
}

/** Calendar-month end date for a plan starting at `startsAt` (ISO string). */
export function planEndDate(plan, startsAt = new Date()) {
  const d = startsAt instanceof Date ? new Date(startsAt.getTime()) : new Date(startsAt);
  if (Number.isNaN(d.getTime())) return null;
  d.setMonth(d.getMonth() + planMonths(plan));
  return d.toISOString();
}

/**
 * Subscription state at `nowMs`:
 *  { status: 'none'|'active'|'expired'|'revoked', daysLeft, endsAt, plan }
 */
export function subscriptionState(subscription, nowMs = Date.now()) {
  if (!subscription || typeof subscription !== 'object') {
    return { status: 'none', daysLeft: 0, endsAt: null, plan: null };
  }
  const plan = subscription.plan || null;
  if (subscription.status === 'revoked') {
    return { status: 'revoked', daysLeft: 0, endsAt: subscription.ends_at || subscription.endsAt || null, plan };
  }
  const endMs = Date.parse(subscription.ends_at || subscription.endsAt || '');
  if (!Number.isFinite(endMs)) return { status: 'none', daysLeft: 0, endsAt: null, plan };
  if (subscription.status === 'expired' || endMs <= nowMs) {
    return { status: 'expired', daysLeft: 0, endsAt: new Date(endMs).toISOString(), plan };
  }
  // A future date on a pending/none/malformed row is not an entitlement.
  // Only an explicit active subscription can unlock paid content.
  if (subscription.status !== 'active') {
    return { status: 'none', daysLeft: 0, endsAt: new Date(endMs).toISOString(), plan };
  }
  return {
    status: 'active',
    daysLeft: Math.max(0, Math.ceil((endMs - nowMs) / 86400000)),
    endsAt: new Date(endMs).toISOString(),
    plan,
  };
}

/**
 * Pick the subscription that actually grants a Pass out of a user's rows.
 *
 * The old client read `.order('created_at', desc).limit(1)` — the NEWEST row.
 * A newer revoked/expired row (revoke → re-grant, refund, admin action) then
 * shadowed an older still-valid row, so a paid student lost the Pass on the
 * next refresh. Prefer the longest still-valid active row, then the newest row
 * (so the UI can honestly say "expired").
 */
export function pickBestSubscription(rows, nowMs = Date.now()) {
  const list = Array.isArray(rows) ? rows.filter((row) => row && typeof row === 'object') : [];
  if (list.length === 0) return null;
  const endMs = (row) => {
    const parsed = Date.parse(row.ends_at || row.endsAt || '');
    return Number.isFinite(parsed) ? parsed : -Infinity;
  };
  const createdMs = (row) => {
    const parsed = Date.parse(row.created_at || row.createdAt || '');
    return Number.isFinite(parsed) ? parsed : -Infinity;
  };
  const valid = list
    .filter((row) => row.status === 'active' && endMs(row) > nowMs)
    .sort((a, b) => endMs(b) - endMs(a));
  if (valid.length > 0) return valid[0];
  return [...list].sort((a, b) => createdMs(b) - createdMs(a))[0];
}

/**
 * Resolve whether a piece of content opens for a user. Payment mode is
 * deliberately not an entitlement: free_beta cannot unlock a paid row.
 * → { unlocked, reason: 'owner'|'free'|'pass'|'locked' }
 */
export function resolveAccess({ isOwner = false, test = null, subscription = null, nowMs = Date.now() } = {}) {
  if (isOwner && test?.is_published === true) return { unlocked: true, reason: 'owner' };
  if (isContentFree(test)) return { unlocked: true, reason: 'free' };
  if (subscriptionState(subscription, nowMs).status === 'active' && test?.is_published === true) {
    return { unlocked: true, reason: 'pass' };
  }
  return { unlocked: false, reason: 'locked' };
}

/** Merge DB/local settings over code defaults (PASS_CONFIG shape). */
export function mergePassSettings(base, override) {
  const out = {
    mode: normalizeMode(base?.mode),
    price3m: Number(base?.prices?.pass_3m ?? base?.price3m) || 99,
    price1y: Number(base?.prices?.pass_1y ?? base?.price1y) || 249,
    upiId: String(base?.upiId || ''),
    razorpayKeyId: String(base?.razorpayKeyId || ''),
  };
  if (!override || typeof override !== 'object') return out;
  if (override.mode) out.mode = normalizeMode(override.mode);
  const p3 = Number(override.price3m ?? override.prices?.pass_3m);
  if (Number.isFinite(p3) && p3 > 0) out.price3m = p3;
  const p1 = Number(override.price1y ?? override.prices?.pass_1y);
  if (Number.isFinite(p1) && p1 > 0) out.price1y = p1;
  if (typeof override.upiId === 'string') out.upiId = override.upiId.trim();
  if (typeof override.razorpayKeyId === 'string') out.razorpayKeyId = override.razorpayKeyId.trim();
  return out;
}

/** Format an ISO pass expiry date cleanly as "DD MMM YYYY" (e.g. "25 Mar 2027"). */
export function formatPassExpiry(iso) {
  if (!iso) return '';
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
