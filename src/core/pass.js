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

function positiveInt(value) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function sequenceNumber(item, context, fields, pattern) {
  for (const field of fields) {
    const number = positiveInt(context[field] ?? item[field]);
    if (number) return number;
  }
  const source = `${item.id || ''} ${item.slug || ''} ${item.title || ''}`;
  const match = source.match(pattern);
  return match ? positiveInt(match[1]) : null;
}

function chapterNumberOf(item, context = {}) {
  const exact = positiveInt(context.chapterNumber ?? item.chapter_number ?? item.chapterNumber ?? item.chapter_no ?? item.chapterNo);
  if (exact) return exact;
  if (Number.isInteger(item.chapter_index) && item.chapter_index >= 0) return item.chapter_index + 1;
  if (Number.isInteger(item.chapterIndex) && item.chapterIndex >= 0) return item.chapterIndex + 1;
  return null;
}

/** Content-specific starter access; an explicit Admin is_free boolean wins. */
/** Only write an access flag when the caller actually supplied one. */
export function optionalFreeFlag(value) {
  return typeof value === 'boolean' ? { is_free: value } : {};
}

export function isContentFree(item, context = {}) {
  if (!item || typeof item !== 'object') return false;
  if (typeof item.is_free === 'boolean') return item.is_free;
  if (typeof item.isFree === 'boolean') return item.isFree;

  const type = String(context.contentType || item.content_type || item.contentType || item.type || '').toLowerCase();
  const category = String(item.category || '').toLowerCase();
  const chapter = chapterNumberOf(item, context);
  const block = positiveInt(item.block_number ?? item.blockNumber ?? item.set_number ?? item.setNumber ?? context.blockNumber);
  if (type === 'note' || type === 'notes' || item.sections) return chapter !== null && chapter <= 5;
  if (type === 'deck' || type === 'flashcard' || item.cards) {
    const index = sequenceNumber(item, context, ['itemNumber', 'deck_number', 'deckNumber', 'deck_index', 'deckIndex'], /(?:deck|set)[-_ #]*(\d+)/i);
    return item.starter_deck === true || item.starterDeck === true || Boolean(index && index <= 2);
  }
  if (type.startsWith('pyq') || category === 'pyq') {
    const index = sequenceNumber(item, context, ['itemNumber', 'pyq_number', 'paper_number'], /(?:paper|pyq|shift)[-_ #]*(\d+)/i);
    return item.starter_paper === true || item.starterPaper === true || index === 1;
  }
  if (type === 'mock_full' || item.mock_type === 'full' || (category === 'mock' && (item.full_length === true || item.is_full_mock === true))) {
    const index = sequenceNumber(item, context, ['itemNumber', 'mock_number', 'mockNumber', 'paper_number'], /(?:mock|paper)[-_ #]*(\d+)/i);
    return index === 1;
  }
  if (type === 'block' || category === 'mock' || block) {
    return chapter !== null && chapter <= 5 && block === 1;
  }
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
 * Resolve whether a piece of content opens for a user.
 * → { unlocked, reason: 'owner'|'beta'|'free'|'pass'|'locked' }
 */
export function resolveAccess({ mode = 'free_beta', isOwner = false, test = null, subscription = null, context = {}, nowMs = Date.now() } = {}) {
  if (isOwner) return { unlocked: true, reason: 'owner' };
  if (normalizeMode(mode) === 'free_beta') return { unlocked: true, reason: 'beta' };
  if (isContentFree(test, context)) return { unlocked: true, reason: 'free' };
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

/** Format an ISO pass expiry date cleanly as "DD MMM YYYY" (e.g. "25 Mar 2027"). */
export function formatPassExpiry(iso) {
  if (!iso) return '';
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
