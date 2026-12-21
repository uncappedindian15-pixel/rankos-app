/**
 * RankVolt Pass — gating semantics (Phase 4). Pure functions, node-tested.
 *
 * Modes (global, DB-configurable via `app_settings`, see REDESIGN §8.8):
 *  - free_beta   : everything open ("Early Access Free" launch beta)
 *  - manual_upi  : is_free content open; PRO content needs an active Pass
 *                  (student pays by UPI → owner grants in 1 click; no AutoPay)
 *  - razorpay    : same gating as manual_upi; checkout via Razorpay hook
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

/** Block 1 of every chapter is the free starter; explicit is_free always wins. */
export function isContentFree(test) {
  if (!test || typeof test !== 'object') return false;
  if (test.is_free === true || test.isFree === true) return true;
  const blockNum = typeof test.block_number === 'number' ? test.block_number : Number(test.block_number);
  if (Number.isInteger(blockNum) && blockNum === 1) return true;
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
  return {
    status: 'active',
    daysLeft: Math.max(0, Math.ceil((endMs - nowMs) / 86400000)),
    endsAt: new Date(endMs).toISOString(),
    plan,
  };
}

/**
 * Resolve whether a piece of content opens for a user.
 * → { unlocked, reason: 'owner'|'beta'|'free'|'pass'|'locked' }
 */
export function resolveAccess({ mode = 'free_beta', isOwner = false, test = null, subscription = null, nowMs = Date.now() } = {}) {
  if (isOwner) return { unlocked: true, reason: 'owner' };
  if (normalizeMode(mode) === 'free_beta') return { unlocked: true, reason: 'beta' };
  if (isContentFree(test)) return { unlocked: true, reason: 'free' };
  if (subscriptionState(subscription, nowMs).status === 'active') return { unlocked: true, reason: 'pass' };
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
