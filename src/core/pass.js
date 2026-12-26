/**
 * RankVolt Pass — the single frontend entitlement utility.
 *
 * The browser is a convenience layer, not the security boundary. Supabase RLS
 * must enforce the same rule for question payloads and other paid content.
 *
 * Access rule:
 *   owner OR active Pass OR an explicitly free item
 * Imported/legacy rows may use agreeing stable numeric aliases when `is_free`
 * is absent. Titles, slugs, IDs, array indices, filtered positions, and registry
 * order never grant access. Server RLS requires the resulting explicit flag.
 * `free_beta` remains a recognized settings value for compatibility, but it is
 * not an entitlement and never opens paid content.
 */

export const PASS_MODES = ['free_beta', 'manual_upi', 'razorpay'];

export function normalizeMode(mode) {
  const value = String(mode || '').trim().toLowerCase();
  if (value === 'manual_upi' || value === 'upi' || value === 'manual') return 'manual_upi';
  if (value === 'razorpay') return 'razorpay';
  return 'free_beta';
}

function positiveInt(value) {
  if (typeof value === 'boolean' || value === null || value === undefined || value === '') return null;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function hasMetadataValue(value) {
  return value !== undefined && value !== null && value !== '';
}

export function explicitFreeFlag(item) {
  if (!item || typeof item !== 'object') return null;
  const fields = ['is_free', 'isFree'].filter((field) => (
    Object.prototype.hasOwnProperty.call(item, field) && item[field] !== undefined
  ));
  if (fields.length === 0) return null;
  const values = fields.map((field) => item[field]);
  // A malformed or conflicting supplied flag is not permission to fall through
  // to a starter rule. Two different booleans are ambiguous too.
  if (values.some((value) => typeof value !== 'boolean') || new Set(values).size !== 1) return false;
  return values[0];
}

function contentTypeOf(item, context = {}) {
  // The content row is authoritative. A derived UI context may describe a
  // legacy row, but must not reclassify a row that already has a type.
  return String(
    item?.content_type
    || item?.contentType
    || item?.type
    || context.contentType
    || context.content_type
    || ''
  ).toLowerCase();
}

function categoryOf(item) {
  return String(item?.category || '').trim().toLowerCase();
}

function mockTypeOf(item) {
  return String(item?.mock_type || item?.mockType || '').trim().toLowerCase();
}

function isFullPaper(item, context = {}) {
  if (!item || typeof item !== 'object') return false;
  const type = contentTypeOf(item, context);
  const mockType = mockTypeOf(item);
  return type === 'mock_full'
    || type === 'pyq_full'
    || mockType === 'full'
    || item.full_length === true
    || item.is_full_mock === true
    || (type === 'pyq' && (item.pyq_type === 'full' || item.pyqType === 'full'));
}

function isFullPyq(item, context = {}) {
  if (!item || typeof item !== 'object') return false;
  const type = contentTypeOf(item, context);
  const category = categoryOf(item);
  return type === 'pyq_full'
    || (category === 'pyq' && isFullPaper(item, context))
    || (type === 'pyq' && (item.pyq_type === 'full' || item.pyqType === 'full'))
    || (mockTypeOf(item) === 'full' && category === 'pyq');
}

function isRegularFullMock(item, context = {}) {
  if (!item || typeof item !== 'object' || isFullPyq(item, context)) return false;
  const type = contentTypeOf(item, context);
  const category = categoryOf(item);
  return type === 'mock_full'
    || (category === 'mock' && isFullPaper(item, context))
    || (mockTypeOf(item) === 'full' && category !== 'pyq');
}

export function isFullMockTest(item, context = {}) {
  return isFullPyq(item, context) || isRegularFullMock(item, context);
}

export function isTestContent(item, context = {}) {
  if (!item || typeof item !== 'object') return false;
  if (isFullMockTest(item, context)) return true;
  const type = contentTypeOf(item, context);
  const category = categoryOf(item);
  const mockType = mockTypeOf(item);
  return ['block', 'mock', 'pyq', 'pyq_subject'].includes(type)
    || ['mock', 'pyq'].includes(category)
    || ['chapter', 'sectional'].includes(mockType)
    || positiveInt(item.block_number ?? item.blockNumber ?? item.set_number ?? item.setNumber) !== null;
}

function readNumberMetadata(record, fields) {
  const supplied = fields.filter((field) => hasMetadataValue(record?.[field]));
  if (supplied.length === 0) return { supplied: false, value: null };
  const values = supplied.map((field) => positiveInt(record[field]));
  // Aliases must agree. A malformed value or conflicting supplied numbers
  // cannot be repaired by another alias or by derived UI context.
  if (values.some((value) => value === null) || new Set(values).size !== 1) {
    return { supplied: true, value: null };
  }
  return { supplied: true, value: values[0] };
}

function stableNumber(item, fields, context = null) {
  // The content row is authoritative. Only a row with no supplied number may
  // use the caller's stable context as a legacy fallback.
  const row = readNumberMetadata(item, fields);
  if (row.supplied) return row.value;
  return readNumberMetadata(context, fields).value;
}

function hasStableNumberInput(item, fields, context = null) {
  return readNumberMetadata(item, fields).supplied
    || readNumberMetadata(context, fields).supplied;
}

function readBooleanMetadata(record, fields) {
  const supplied = fields.filter((field) => hasMetadataValue(record?.[field]));
  if (supplied.length === 0) return { supplied: false, value: false };
  const values = supplied.map((field) => (
    typeof record[field] === 'boolean' ? record[field] : null
  ));
  if (values.some((value) => value === null) || new Set(values).size !== 1) {
    return { supplied: true, value: null };
  }
  return { supplied: true, value: values[0] };
}

function stableBoolean(item, fields, context = null) {
  const row = readBooleanMetadata(item, fields);
  if (row.supplied) return row.value;
  return readBooleanMetadata(context, fields).value;
}

/**
 * Legacy fallback for a null/undefined flag on a full paper.
 * Only explicit stable number aliases are accepted. Titles, slugs, IDs, and
 * block_number are display/provenance metadata, never entitlement authority:
 * live rows contain anomalous block values such as 865 and 966.
 */
function fallbackFullPaperFree(item, context, kind) {
  const starterFields = kind === 'pyq'
    ? ['starter_paper', 'starterPaper']
    : ['starter_mock', 'starterMock'];
  const starter = stableBoolean(item, starterFields, context);
  if (starter === null) return false;
  if (starter === true) return true;

  const fields = kind === 'pyq'
    ? ['pyq_number', 'pyqNumber', 'paper_number', 'paperNumber']
    : ['mock_number', 'mockNumber', 'paper_number', 'paperNumber'];
  const number = stableNumber(item, fields, context);
  if (hasStableNumberInput(item, fields, context) && number === null) return false;
  return number === 1;
}

const CHAPTER_NUMBER_FIELDS = ['chapter_number', 'chapterNumber', 'chapter_no', 'chapterNo'];
const BLOCK_NUMBER_FIELDS = ['block_number', 'blockNumber', 'set_number', 'setNumber'];

function chapterNumberOf(item, context = {}) {
  // `chapter_index`/`chapterIndex` are deliberately not accepted here. They
  // are commonly populated from a map or fetched array and are not stable
  // provenance. Legacy free classification needs an explicit chapter number.
  return stableNumber(item, CHAPTER_NUMBER_FIELDS, context);
}

function blockNumberOf(item, context = {}) {
  return stableNumber(item, BLOCK_NUMBER_FIELDS, context);
}

/** Canonical persisted block number; never derives one from identity or order. */
export function getStableBlockNumber(item, context = {}) {
  return blockNumberOf(item, context);
}

/**
 * Content-specific free predicate. An explicit Admin `is_free` boolean always
 * wins, including false. Full papers use the stable fallback above; notes,
 * decks and chapter blocks only use persisted/stable metadata for legacy rows.
 * Subject-wise PYQs have no positional free fallback.
 */
export function isContentFree(item, context = {}) {
  if (!item || typeof item !== 'object') return false;
  const explicit = explicitFreeFlag(item);
  if (explicit !== null) return explicit;

  if (isFullPyq(item, context)) return fallbackFullPaperFree(item, context, 'pyq');
  if (isRegularFullMock(item, context)) return fallbackFullPaperFree(item, context, 'mock');

  const type = contentTypeOf(item, context);
  const category = categoryOf(item);
  const chapter = chapterNumberOf(item, context);
  const block = blockNumberOf(item, context);

  if (type === 'pyq_subject' || type === 'pyq' || category === 'pyq') return false;
  if (type === 'note' || type === 'notes' || item.sections) {
    return chapter !== null && chapter <= 5;
  }
  if (type === 'deck' || type === 'flashcard' || item.cards) {
    // Deck indices and numbers embedded in slugs/titles are not provenance.
    const starter = stableBoolean(item, ['starter_deck', 'starterDeck'], context);
    if (starter === null) return false;
    if (starter === true) return true;
    const fields = ['deck_number', 'deckNumber'];
    const number = stableNumber(item, fields, context);
    if (hasStableNumberInput(item, fields, context) && number === null) return false;
    return number !== null && number <= 2;
  }
  if (type === 'block' || category === 'mock' || block !== null) {
    return chapter !== null && chapter <= 5 && block === 1;
  }
  return false;
}

/** Named test predicate used by catalog, CBT, weak-drill and payload paths. */
export function isTestFree(item, context = {}) {
  return isContentFree(item, context);
}

/** Real full-paper counts for a non-paid exam-list strip. */
export function getExamMockAccess(tests = []) {
  const rows = (Array.isArray(tests) ? tests : []).filter((test) => test && test.is_published !== false);
  const mocks = rows.filter((test) => isRegularFullMock(test));
  const pyqs = rows.filter((test) => isFullPyq(test));
  const summarize = (list) => {
    const free = list.filter((test) => isTestFree(test)).length;
    return { total: list.length, free, locked: list.length - free };
  };
  const mock = summarize(mocks);
  const pyq = summarize(pyqs);
  return {
    mock,
    pyq,
    total: mock.total + pyq.total,
    free: mock.free + pyq.free,
    locked: mock.locked + pyq.locked,
  };
}

export function planMonths(plan) {
  return plan === 'pass_1y' ? 12 : 3;
}

/** Calendar-month end date for a plan starting at `startsAt`. */
export function planEndDate(plan, startsAt = new Date()) {
  const date = startsAt instanceof Date ? new Date(startsAt.getTime()) : new Date(startsAt);
  if (Number.isNaN(date.getTime())) return null;
  date.setMonth(date.getMonth() + planMonths(plan));
  return date.toISOString();
}

/** Subscription state at `nowMs`: none/active/expired/revoked. */
export function subscriptionState(subscription, nowMs = Date.now()) {
  if (!subscription || typeof subscription !== 'object') {
    return { status: 'none', daysLeft: 0, endsAt: null, plan: null };
  }
  const plan = subscription.plan || null;
  const endsAt = subscription.ends_at || subscription.endsAt || null;
  if (subscription.status === 'revoked') {
    return { status: 'revoked', daysLeft: 0, endsAt, plan };
  }
  // A pending, failed, or otherwise unrecognized row is not a Pass. The
  // expiry date alone must never turn an inactive subscription into access.
  if (subscription.status !== 'active' && subscription.status !== 'expired') {
    return { status: 'none', daysLeft: 0, endsAt, plan };
  }
  const endMs = Date.parse(endsAt || '');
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

/** Strict test entitlement for lightweight callers and tests. */
export function canAccessTest(test, userPass = null, options = {}) {
  const { isOwner = false, context = {}, nowMs = Date.now() } = options || {};
  if (isOwner === true) return true;
  if (test?.is_published === false) return false;
  if (isTestFree(test, context)) return true;
  if (typeof userPass === 'boolean') return userPass;
  return subscriptionState(userPass, nowMs).status === 'active';
}

/**
 * Resolve content access. The result is deliberately explicit so UI and
 * server-side enforcement can be audited against the same matrix.
 * → { unlocked, reason: 'owner'|'free'|'pass'|'locked' }
 */
export function resolveAccess({
  mode = 'free_beta',
  isOwner = false,
  test = null,
  subscription = null,
  context = {},
  nowMs = Date.now(),
  hasPass = false,
} = {}) {
  // `mode` is intentionally not an access bypass. It remains in the signature
  // for existing callers/settings compatibility.
  void mode;
  if (isOwner === true) return { unlocked: true, reason: 'owner' };
  if (test?.is_published === false) return { unlocked: false, reason: 'locked' };
  if (isContentFree(test, context)) return { unlocked: true, reason: 'free' };
  if (hasPass === true || subscriptionState(subscription, nowMs).status === 'active') {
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
  const price3m = Number(override.price3m ?? override.prices?.pass_3m);
  if (Number.isFinite(price3m) && price3m > 0) out.price3m = price3m;
  const price1y = Number(override.price1y ?? override.prices?.pass_1y);
  if (Number.isFinite(price1y) && price1y > 0) out.price1y = price1y;
  if (typeof override.upiId === 'string') out.upiId = override.upiId.trim();
  if (typeof override.razorpayKeyId === 'string') out.razorpayKeyId = override.razorpayKeyId.trim();
  return out;
}

/** Format an ISO pass expiry date cleanly as "DD MMM YYYY". */
export function formatPassExpiry(iso) {
  if (!iso) return '';
  const date = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Only write an access flag when the caller actually supplied one. */
export function optionalFreeFlag(value) {
  return typeof value === 'boolean' ? { is_free: value } : {};
}

/** Persist only a valid explicit flag; malformed/conflicting aliases become paid. */
export function optionalFreeFlagForRecord(record) {
  const value = explicitFreeFlag(record);
  return value === null ? {} : { is_free: value };
}
