/**
 * RankVolt backend service — Supabase (PostgreSQL + RLS) replacement for the
 * legacy Firebase layer. Keeps the same authService/dbService surface the UI
 * already consumes, so screens stay intact while the storage engine changes.
 *
 * Security model:
 *  - Browser uses ONLY the public anon key; Row Level Security enforces access.
 *  - Listings read `public.tests` metadata only — never `questions_json`.
 *  - Question payloads are fetched on demand and cached in IndexedDB with a
 *    `version` check (`test_payload_${id}`) so students refetch only updates.
 *  - Attempts/mistakes/profile writes are scoped to `auth.uid()` by RLS.
 *  - Leaderboard goes through the privacy-safe `get_leaderboard` RPC (no emails).
 */
import { getSupabase, initializeAuth as initializeSupabaseAuth, signInWithGoogle as supabaseSignInWithGoogle, signInWithGoogleIdToken as supabaseSignInWithGoogleIdToken, getAuthSession, getAccessToken, onAuthStateChange as supabaseOnAuthStateChange, signOut as supabaseSignOut, fetchProfile, saveProfilePatch, isOwnerEmail, OWNER_EMAIL } from '../lib/supabase';
import { logger } from '../lib/logger.js';
import {
  getCachedTestPayload,
  setCachedTestPayload,
  getCachedNotes,
  setCachedNotes,
  getCatalogManifest,
  setCatalogManifest,
  clearOfflineCache
} from '../lib/idbCache';
import { getISOWeekKey, getLocalDateKey } from '../shared/testUtils';
import { optionalFreeFlag } from '../core/pass.js';
import { getCacheWriteGeneration } from './cacheGeneration.js';

export const APP_CONFIG = {
  APP_NAME: 'RankVolt',
  OWNER_EMAIL,
  SUPABASE_ENABLED: Boolean(getSupabase())
};

export const APP_NAME = APP_CONFIG.APP_NAME;
export { OWNER_EMAIL };
export const STORAGE_KEY = 'rankvolt_prod_state_v1';
export const ACTIVE_TEST_KEY = 'rankvolt_active_test_v1';
const CATALOG_CACHE_KEY = 'rankvolt_catalog_cache_v1';
const CATALOG_CACHE_TTL_MS = 15 * 60 * 1000;

function catalogCacheKey(scope) {
  const value = String(scope || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  return value ? `${CATALOG_CACHE_KEY}:${value}` : null;
}

function scopeAllowsPaid(scope) {
  // This is only a client-side hint. The payload query below is always
  // revalidated by RLS; legacy beta/owner labels are not entitlement evidence.
  return /(^|:)(unlocked|pass)(:|$)/.test(String(scope || ''));
}

function explicitlyFreeRow(item) {
  if (!item || item.is_published !== true) return false;
  if (typeof item.is_free === 'boolean') return item.is_free;
  // This alias is only for an already normalized frontend row. A conflicting
  // explicit database false (or a null database value) must never be
  // overridden by stale derived state.
  return item.is_free === undefined && item.isFree === true;
}

function explicitlyFreeOfflineRow(item) {
  // Cached payloads are not allowed to rely on a missing publication flag or
  // a derived alias: both must be present and explicitly free.
  return item?.is_published === true && item?.is_free === true;
}

function notesForCache(notes, scope) {
  const list = Array.isArray(notes) ? notes : [];
  if (scopeAllowsPaid(scope)) return list;
  return list.filter(explicitlyFreeRow);
}

// A locked listing is useful metadata, not a protected document. Keep only
// relational fields when a paid body is absent or an old cache is sanitized.
function noteMetadataOnly(note) {
  return {
    id: note?.id,
    slug: note?.slug,
    exam_id: note?.exam_id,
    subject: note?.subject,
    chapter: note?.chapter,
    title: note?.title,
    version: note?.version ?? 1,
    is_free: note?.is_free === true,
    is_published: note?.is_published === true,
    created_at: note?.created_at,
    updated_at: note?.updated_at,
  };
}

function notesForOfflineCache(notes) {
  return (Array.isArray(notes) ? notes : [])
    .filter((note) => note?.is_published === true)
    .map((note) => explicitlyFreeOfflineRow(note) ? note : noteMetadataOnly(note));
}

function notesForOfflineFallback(notes) {
  // A stale manifest is not a current entitlement check. If the network read
  // failed, a cached free -> paid change may be invisible; return metadata only
  // rather than risking a protected document or stale Free label.
  return (Array.isArray(notes) ? notes : [])
    .filter((note) => note?.is_published === true)
    .map((note) => ({ ...noteMetadataOnly(note), is_free: false }));
}

// Locked notes remain visible as metadata, but their document is never copied
// into the catalog. The body query below is restricted to explicitly free rows
// for a free scope; the base-table RLS remains the final authority.
function mergeNoteMetadata(metadata, bodies, paidScope) {
  const bodyById = new Map((Array.isArray(bodies) ? bodies : [])
    .filter((note) => note?.id)
    .map((note) => [note.id, note]));
  return (Array.isArray(metadata) ? metadata : []).map((note) => {
    const body = bodyById.get(note.id);
    const currentAllowsBody = paidScope || explicitlyFreeRow(note);
    if (body && currentAllowsBody && noteHasDocument(body) && (paidScope || explicitlyFreeRow(body))) return body;
    return note;
  });
}

function metadataOnlyTest(test) {
  if (!test || typeof test !== 'object') return test;
  const copy = { ...test };
  [
    'questions', 'questions_json', 'question_json', 'question', 'answers',
    'payload', 'content_json', 'cards', 'cards_json', 'sections', 'body',
  ].forEach((key) => { delete copy[key]; });
  return copy;
}

export const IS_LOCAL_DEV = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
export const IS_PREVIEW_HOST = IS_LOCAL_DEV || (typeof window !== 'undefined' && window.location.hostname.endsWith('.e2b.app'));

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIST_LIMIT = 1000;
// Every column mapTestRow reads — a missing one silently becomes false/null
// (e.g. free tests showing as locked).
const TEST_LIST_COLUMNS = 'id,slug,title,exam_id,category,subject,chapter,shift_label,year,duration_mins,total_questions,positive_marks,negative_marks,sections_meta,content_type,block_number,paper,track,is_free,cutoff_benchmark,version,is_published,created_at,updated_at';
// Every column mapNoteRow reads (Wave 2: explicit lists replace select('*')).
const NOTE_COLUMNS = 'id,slug,exam_id,subject,chapter,title,version,is_free,is_published,created_at,updated_at,content_json';
const NOTE_META_COLUMNS = 'id,slug,exam_id,subject,chapter,title,version,is_free,is_published,created_at,updated_at';

export function isUuid(value) {
  return UUID_RE.test(String(value || ''));
}

function sb() {
  return getSupabase();
}

async function fetchAllPages(table, select, { pageSize = LIST_LIMIT, maxRows = 20000, applyQuery = null } = {}) {
  const client = sb();
  if (!client) throw new Error('Supabase is not configured');
  let out = [];
  let from = 0;
  for (;;) {
    let query = client.from(table).select(select);
    if (applyQuery) query = applyQuery(query);
    const { data, error } = await query.range(from, from + pageSize - 1);
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    out = out.concat(rows);
    if (rows.length < pageSize || out.length >= maxRows) break;
    from += pageSize;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Row → app shape mappers
// ---------------------------------------------------------------------------

function mapAdminUserRow(p, stats) {
  const name = String(p.full_name || '').trim();
  return {
    id: p.id,
    uid: p.id,
    email: p.email || '',
    displayName: name || (p.email ? String(p.email).split('@')[0] : 'Student'),
    firstName: name ? name.split(/\s+/)[0] : 'Student',
    photoURL: '',
    avatarId: p.avatar_id || 'avatar_1',
    targetExam: p.selected_exam || null,
    xp: Number(p.total_xp) || 0,
    proExpiresAt: p.pro_expires_at || null,
    referralCode: p.referral_code || null,
    referredByCode: p.referred_by_code || null,
    role: p.role || 'student',
    freeReferralDaysEarned: Number(p.free_referral_days_earned) || 0,
    streak: 0,
    testsCompletedCount: stats.tests,
    totalSolvedCount: stats.solved,
    completedAttempts: null,
    loginCount: 1,
    deviceType: 'Web',
    lastLoginAt: p.updated_at || null,
    updatedAt: p.updated_at || null,
    joinedAt: p.created_at || null
  };
}

export function mapTestRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    exam_id: row.exam_id,
    category: row.category,
    subject: row.subject ?? null,
    chapter: row.chapter ?? null,
    topic: row.subject ?? null,
    shift_label: row.shift_label ?? null,
    year: row.year ?? null,
    duration_mins: row.duration_mins ?? 120,
    duration_minutes: row.duration_mins ?? 120,
    total_questions: row.total_questions ?? 0,
    questionCount: row.total_questions ?? 0,
    positive_marks: Number(row.positive_marks ?? 1),
    negative_marks: Number(row.negative_marks ?? 0),
    marks_positive: Number(row.positive_marks ?? 1),
    marks_negative: Number(row.negative_marks ?? 0),
    sections_meta: Array.isArray(row.sections_meta) ? row.sections_meta : [],
    // Phase 2 study pillars (columns land with the approved §8.1 migration —
    // read-side passthrough only, so this is safe before the migration runs):
    content_type: row.content_type || null,
    block_number: typeof row.block_number === 'number' ? row.block_number : null,
    paper: row.paper || null,
    track: row.track || null,
    // Missing metadata fails closed in the access classifier; never infer a
    // free paper from its number, title, or position in a filtered catalog.
    is_free: typeof row.is_free === 'boolean' ? row.is_free : undefined,
    cutoff_benchmark: typeof row.cutoff_benchmark === 'number' ? row.cutoff_benchmark : null,
    version: row.version ?? 1,
    is_published: row.is_published === true,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function mapNoteRow(row = {}) {
  const { content_json, ...top } = row;
  const body = content_json && typeof content_json === 'object' && !Array.isArray(content_json)
    ? { ...content_json }
    : {};
  // The relational columns are the access/routing source of truth. Older note
  // JSON can contain stale copies of these fields; never let content_json
  // override them or the UI can disagree with the server-side RLS policy.
  delete body.is_free;
  delete body.isFree;
  delete body.is_published;
  return {
    ...body,
    id: top.id,
    slug: top.slug,
    exam_id: top.exam_id,
    subject: top.subject,
    chapter: top.chapter,
    title: top.title,
    version: top.version ?? body.version ?? 1,
    // A missing relational flag is not proof of free access. Normalize it to
    // false so stale JSON or an alias cannot reopen the note body.
    is_free: typeof top.is_free === 'boolean' ? top.is_free : false,
    is_published: top.is_published === true,
    created_at: top.created_at,
    updated_at: top.updated_at,
  };
}

function noteHasDocument(note) {
  if (!note || typeof note !== 'object') return false;
  if (note.content_json !== undefined && note.content_json !== null) return true;
  const relationalKeys = new Set([
    'id', 'slug', 'exam_id', 'subject', 'chapter', 'title', 'version',
    'is_free', 'is_published', 'created_at', 'updated_at',
  ]);
  const routingKeys = new Set([
    'isFree', 'accessFree', 'chapter_slug', 'chapter_number', 'chapterNumber',
    'chapter_no', 'chapterNo', 'content_type', 'contentType',
  ]);
  // mapNoteRow flattens JSON into the note. Recognize any non-relational body
  // field (including legacy `body`/`summary`) as a document, not just sections.
  return Object.keys(note).some((key) => !relationalKeys.has(key)
    && !routingKeys.has(key) && note[key] !== undefined);
}

function noteToRow(note) {
  const { id, slug, exam_id, subject, chapter, title, version, is_published, is_free, isFree: _isFreeAlias, accessFree: _accessFree, created_at: _createdAt, updated_at: _updatedAt, content_json: rawContent, ...body } = note || {};
  const content = rawContent && typeof rawContent === 'object' && !Array.isArray(rawContent)
    ? { ...rawContent, ...body }
    : body;
  return {
    slug: String(slug || id || '').trim(),
    exam_id: String(exam_id || '').trim(),
    subject: String(subject || '').trim(),
    chapter: String(chapter || title || '').trim(),
    title: String(title || chapter || '').trim(),
    version: Number(version) || 1,
    // is_free column arrives with the §8.2 migration; only send when set.
    ...(is_free !== undefined ? { is_free: is_free === true } : {}),
    is_published: is_published === true,
    content_json: content
  };
}

function mapAttemptRow(row) {
  const extra = row.answers_json && typeof row.answers_json === 'object' ? row.answers_json : {};
  return {
    ...extra,
    id: row.id,
    clientId: row.client_attempt_id || extra.clientId || null,
    client_attempt_id: row.client_attempt_id || extra.clientId || null,
    testId: row.test_id,
    date: row.completed_at || row.created_at,
    score: Number(row.score) || 0,
    maxScore: Number(row.max_score) || 0,
    scorePct: Number(extra.scorePct) || (Number(row.max_score) > 0 ? Math.max(0, Math.round((Number(row.score) / Number(row.max_score)) * 100)) : 0),
    correct: Number(row.correct_count) || 0,
    wrong: Number(row.wrong_count) || 0,
    skipped: Number(row.unattempted_count) || 0,
    accuracy: Number(row.accuracy) || 0,
    timeTakenSec: Number(row.time_taken_sec) || 0,
    isFirstAttempt: typeof row.is_first_attempt === 'boolean' ? row.is_first_attempt : extra.isFirstAttempt,
    attemptKind: typeof row.attempt_kind === 'string' ? row.attempt_kind : extra.attemptKind
  };
}

function mapMistakeRow(row) {
  const createdAt = Date.parse(row.created_at || '') || Date.now();
  return {
    key: row.question_key,
    testId: row.test_id || String(row.question_key || '').split('__')[0] || null,
    examId: row.exam_id,
    subject: row.subject || 'General',
    topic: row.chapter || row.subject || 'General',
    question: row.question_snapshot || {},
    savedAt: createdAt,
    intervalDays: 1,
    nextReviewAt: createdAt + 86400000
  };
}

// ---------------------------------------------------------------------------
// PROFILE ROW ADAPTER (single snake_case → camelCase normalization layer)
// ---------------------------------------------------------------------------
// Every DB row read by the UI passes through here once; App code only ever
// sees camelCase fields (selected_exam → selectedExam, full_name → displayName,
// whatsapp_number → whatsappNumber, …). Fields that live in local state today
// are exposed as null so the UI's typeof/Array guards keep local values —
// they are never read as undefined mid-hydration.
function mapProfileRow(profile, extras = {}) {
  const selectedExam = profile?.selected_exam || null;
  const avatarId = profile?.avatar_id || 'avatar_1';
  return {
    uid: profile?.id || null,
    email: profile?.email || '',
    fullName: profile?.full_name || '',
    displayName: profile?.full_name || '',
    avatarId,
    avatar: avatarId,
    selectedExam,
    targetExam: selectedExam,
    hasSelectedExam: Boolean(selectedExam),
    whatsappNumber: profile?.whatsapp_number || '',
    totalXp: Number(profile?.total_xp) || 0,
    badges: Array.isArray(profile?.badges) ? profile.badges : [],
    proExpiresAt: profile?.pro_expires_at || null,
    referralCode: profile?.referral_code || null,
    referredByCode: profile?.referred_by_code || null,
    referredByUserId: profile?.referred_by_user_id || null,
    role: profile?.role || 'student',
    freeReferralDaysEarned: Number(profile?.free_referral_days_earned) || 0,
    xp: typeof extras.xp === 'number' ? extras.xp : Number(profile?.total_xp) || 0,
    completedAttempts: Array.isArray(extras.completedAttempts) ? extras.completedAttempts : [],
    savedMistakes: Array.isArray(extras.savedMistakes) ? extras.savedMistakes : [],
    // Local-progress mirrors — null means "no cloud value, keep local".
    weeklyXp: null,
    weekKey: null,
    streak: null,
    lastActiveDate: null,
    examDates: null,
    examDate: null,
    focusSessionsCompleted: null,
    masteredMistakeKeys: null,
    mistakesClearedToday: null,
    mistakesClearedDate: null,
    bookmarkedNotes: null,
    revisedNotes: Array.isArray(extras.revisedNotes) ? extras.revisedNotes : [],
    uiLang: null,
    liteMode: null,
    bestBlitzXp: null,
    dailyGoals: null,
    dailyGoalsDate: null,
    cleanProfileV2: null
  };
}

// AUTH SERVICE
// ---------------------------------------------------------------------------

const authService = {
  isAdmin(user) {
    // Owner-only, derived from the locked owner email (matches is_admin() RLS).
    return Boolean(user && isOwnerEmail(user.email));
  },
  isOwner(user) {
    return this.isAdmin(user);
  },
  normalizeUser(authUser) {
    if (!authUser) return null;
    const email = String(authUser.email || '').trim().toLowerCase();
    const meta = authUser.user_metadata || {};
    const rawName = String(meta.full_name || meta.name || meta.avatar_name || email.split('@')[0] || 'Aspirant');
    const nameParts = rawName.trim().split(/\s+/).filter(Boolean);
    const parsedFirst = nameParts.length > 1 && nameParts[0].toLowerCase() === 'the'
      ? nameParts[1]
      : nameParts[0] || 'Aspirant';
    const firstName = isOwnerEmail(email) ? 'Pushpendra' : parsedFirst;
    const photoURL = meta.avatar_url || meta.picture || '';
    return {
      uid: authUser.id,
      email,
      firstName,
      displayName: isOwnerEmail(email) ? 'Pushpendra Singh' : rawName,
      photoURL,
      photoInitial: firstName.charAt(0).toUpperCase(),
      provider: 'supabase_google',
      isAdmin: isOwnerEmail(email),
      isDemo: false
    };
  },
  // Back-compat alias used by older call sites.
  normalizeFirebaseUser(authUser) {
    return this.normalizeUser(authUser);
  },
  async initializeAuth() {
    return initializeSupabaseAuth();
  },
  async signInWithGoogle() {
    // Full-page redirect stays in this browser context; session settles through
    // Supabase's detectSessionInUrl before INITIAL_SESSION is emitted.
    // signInWithOAuth returns { provider, url } — NEVER treat that as a user
    // object (it has no email/uid and crashed renders with
    // "Cannot read properties of undefined (reading 'toLowerCase')").
    await supabaseSignInWithGoogle();
    const session = await getAuthSession();
    return session?.user ? this.normalizeUser(session.user) : null;
  },
  async signInWithGoogleIdToken(idToken, rawNonce) {
    const result = await supabaseSignInWithGoogleIdToken(idToken, rawNonce);
    return result?.user ? this.normalizeUser(result.user) : null;
  },
  async checkRedirectResult() {
    const session = await getAuthSession();
    return session?.user ? this.normalizeUser(session.user) : null;
  },
  onAuthChange(callback) {
    return supabaseOnAuthStateChange((authUser, event) => {
      callback(this.normalizeUser(authUser), event);
    });
  },
  async getIdToken(forceRefresh = false) {
    return getAccessToken(forceRefresh);
  },
  async signOut() {
    await supabaseSignOut();
    return true;
  }
};

// ---------------------------------------------------------------------------
// DB SERVICE
// ---------------------------------------------------------------------------

const dbService = {
  // -------------------------------------------------- local light state
  loadLocal() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  saveLocal(state) {
    try {
      // Never dump the full tests/notes catalog into STORAGE_KEY (quota safety).
      // The user object is intentionally NOT persisted here either: identity
      // comes from Supabase's own session (rankvolt-auth). Boot reads that
      // key via src/lib/sessionHint.js to decide splash-vs-login on the
      // first frame instead of mistaking a signed-in student for a guest.
      const light = {
        theme: state.theme,
        uiLang: state.uiLang,
        liteMode: state.liteMode,
        targetExamId: state.targetExamId,
        hasSelectedExam: state.hasSelectedExam,
        examDates: state.examDates || {},
        attempts: (state.attempts || []).slice(0, 50),
        mistakes: (state.mistakes || []).slice(0, 100),
        masteredMistakeKeys: (state.masteredMistakeKeys || []).slice(0, 500),
        mistakesClearedToday: state.mistakesClearedToday || 0,
        mistakesClearedDate: state.mistakesClearedDate || null,
        bookmarkedNotes: state.bookmarkedNotes || [],
        revisedNotes: state.revisedNotes || [],
        rewardedNoteIds: state.rewardedNoteIds || [],
        dailyGoals: state.dailyGoals || [],
        streakDays: state.streakDays || 0,
        lastActiveDate: state.lastActiveDate || null,
        xp: state.xp || 0,
        weeklyXp: state.weeklyXp || 0,
        weekKey: state.weekKey || getISOWeekKey(),
        focusSessionsCompleted: state.focusSessionsCompleted || 0,
        dailyGoalsDate: state.dailyGoalsDate || getLocalDateKey(),
        avatarId: state.avatarId || 'sky_fox',
        equippedBadgeId: state.equippedBadgeId || null,
        bestBlitzXp: state.bestBlitzXp || 0
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(light));
      return true;
    } catch {
      return false;
    }
  },

  // -------------------------------------------------- 15-min catalog cache
  readCatalogCache(scope = null) {
    const key = catalogCacheKey(scope);
    if (!key) return null;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.cachedAt !== 'number') return null;
      if (Date.now() - parsed.cachedAt > CATALOG_CACHE_TTL_MS) return null;
      return parsed;
    } catch {
      return null;
    }
  },
  writeCatalogCache(payload, scope = null) {
    const key = catalogCacheKey(scope);
    if (!key) return false;
    try {
      window.localStorage.setItem(key, JSON.stringify({ ...payload, cachedAt: Date.now(), cacheScope: scope }));
      return true;
    } catch {
      // ignore quota errors
      return false;
    }
  },
  clearCatalogCache() {
    try {
      const keys = [];
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (key === CATALOG_CACHE_KEY || key?.startsWith(`${CATALOG_CACHE_KEY}:`)) keys.push(key);
      }
      keys.forEach((key) => window.localStorage.removeItem(key));
      window.localStorage.removeItem(CATALOG_CACHE_KEY);
    } catch {
      // ignore
    }
  },
  hasCatalogCache() {
    try {
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (key === CATALOG_CACHE_KEY || key?.startsWith(`${CATALOG_CACHE_KEY}:`)) return true;
      }
    } catch {
      // ignore
    }
    return false;
  },

  // -------------------------------------------------- catalog (listings)
  /**
   * Listings query ONLY `public.tests` metadata + `public.notes` (versioned).
   * `questions_json` is NEVER touched here — payloads load per-test on demand.
   */
  async fetchCatalog({ forceRefresh = false, cacheScope = null, isCurrent = null } = {}) {
    const writeGeneration = getCacheWriteGeneration();
    const canCommit = () => writeGeneration === getCacheWriteGeneration()
      && (typeof isCurrent !== 'function' || isCurrent());
    if (!canCommit()) return null;
    const client = sb();
    // Always revalidate catalog metadata while online. The local catalog is an
    // offline fallback, not a 15-minute authority over access/publish changes.
    // Note bodies still use the version/access signature cache below.
    if (!client) return { tests: null, notes: null, examConfig: {}, voteCounts: {}, votedByUid: {}, globalSettings: null, cloudLive: false };
    const cachedFallback = !forceRefresh && cacheScope ? this.readCatalogCache(cacheScope) : null;
    const paidScope = scopeAllowsPaid(cacheScope);
    try {
      // Wave 2: range-paged catalog reads — no silent 1000-row truncation
      // as the catalog grows. A tests failure throws into the stale-manifest
      // fallback below (same as before); a notes failure degrades to an
      // empty notes list while tests still return (same as before).
      const [testsRows, meta] = await Promise.all([
        fetchAllPages('tests', TEST_LIST_COLUMNS, {
          applyQuery: (q) => q.eq('is_published', true).order('id', { ascending: true })
        }),
        // The metadata view deliberately has no content_json column. Base-table
        // RLS still protects every protected document below.
        fetchAllPages('notes_catalog', NOTE_META_COLUMNS, {
          applyQuery: (q) => q
            .eq('is_published', true)
            .order('created_at', { ascending: true })
            .order('id', { ascending: true })
        }).catch(() => [])
      ]);

      if (!canCommit()) return null;
      const tests = testsRows.map(mapTestRow).sort((a, b) => {
        const yearDiff = (Number(b.year) || 0) - (Number(a.year) || 0);
        if (yearDiff !== 0) return yearDiff;
        return String(a.title || '').localeCompare(String(b.title || ''));
      });
      // Metadata stays visible for locked cards. Only question bodies are
      // restricted; the server RLS policy remains the final authority.

      // Notes: metadata query first. Never request a paid note body just to
      // filter it out in the browser; RLS remains the final server-side gate.
      // Reuse a scoped body cache only when it covers every currently allowed
      // note, so an old filtered-empty response cannot hide a valid note.
      let notes = [];
      const noteMetadata = meta.map(mapNoteRow);
      const accessibleNoteMetadata = notesForCache(noteMetadata, cacheScope);
      const signature = meta.map((n) => (
        `${n.id}@${n.version}@${n.is_free === true ? 'free' : n.is_free === false ? 'paid' : 'legacy'}@${n.is_published === true ? 'published' : 'draft'}`
      )).sort().join('|');
      const cachedNotes = cacheScope && canCommit()
        ? await getCachedNotes(signature, cacheScope, writeGeneration, canCommit)
        : null;
      if (!canCommit()) return null;
      const cachedNoteList = Array.isArray(cachedNotes) ? cachedNotes : null;
      const cachedById = new Map((cachedNoteList || [])
        .filter((note) => note?.id)
        .map((note) => [note.id, note]));
      const cacheCoversAccessibleNotes = accessibleNoteMetadata.every((note) => {
        const cached = cachedById.get(note.id);
        return cached && noteHasDocument(cached) && (paidScope || explicitlyFreeRow(cached));
      });
      // A paid body may never be reused from a cache, even under a Pass scope.
      // Paid metadata-only entries are safe and keep the listing available.
      const cachedNotesAreSafe = (cachedNoteList || []).every((note) => (
        explicitlyFreeRow(note) || !noteHasDocument(note)
      ));
      if (meta.length > 0 && cachedNoteList && cacheCoversAccessibleNotes && cachedNotesAreSafe) {
        notes = mergeNoteMetadata(noteMetadata, cachedNoteList, paidScope);
      } else {
        let fullNotes = [];
        if (accessibleNoteMetadata.length > 0) {
          fullNotes = await fetchAllPages('notes', NOTE_COLUMNS, {
            applyQuery: (q) => q
              .eq('is_published', true)
              .in('id', accessibleNoteMetadata.map((note) => note.id))
              .order('created_at', { ascending: true })
              .order('id', { ascending: true })
          }).catch(() => []);
          if (!canCommit()) return null;
        }
        notes = mergeNoteMetadata(noteMetadata, fullNotes.map(mapNoteRow), paidScope);
        if (cacheScope && canCommit()) {
          // Offline caches contain free documents plus paid metadata only.
          const cacheableNotes = notes.map((note) => (
            explicitlyFreeOfflineRow(note) ? note : noteMetadataOnly(note)
          ));
          await setCachedNotes(signature, cacheableNotes, cacheScope, writeGeneration, canCommit);
        }
      }
      if (!canCommit()) return null;

      const payload = {
        tests,
        notes,
        examConfig: {},
        voteCounts: {},
        votedByUid: {},
        globalSettings: null,
        catalogSource: 'supabase'
      };
      if (cacheScope && canCommit()) {
        // Never persist a Pass-only document in the offline catalog either.
        const cachePayload = {
          ...payload,
          tests: tests.map(metadataOnlyTest),
          notes: notesForOfflineCache(notes),
        };
        this.writeCatalogCache(cachePayload, cacheScope);
        await setCatalogManifest(cachePayload, cacheScope, writeGeneration, canCommit);
      }
      if (!canCommit()) return null;
      return { ...payload, fromCache: false, cloudLive: true };
    } catch (err) {
      if (!canCommit()) return null;
      logger.warn('catalog fetch fallback', err);
      const stale = (cacheScope && canCommit()
        ? await getCatalogManifest(cacheScope, writeGeneration, canCommit)
        : null) || cachedFallback;
      if (!canCommit()) return null;
      if (stale && Array.isArray(stale.tests) && stale.tests.length > 0) {
        // A stale unlocked manifest may predate Pass expiry or a free -> paid
        // row change. Never return document bodies or embedded question payloads
        // from that unverified offline fallback.
        return {
          ...stale,
          tests: stale.tests.map(metadataOnlyTest),
          notes: notesForOfflineFallback(stale.notes),
          fromCache: true,
          cloudLive: true,
        };
      }
      return { tests: null, notes: null, examConfig: {}, voteCounts: {}, votedByUid: {}, globalSettings: null, cloudLive: false };
    }
  },

  // -------------------------------------------------- profile hydration
  /**
   * Assembles the legacy-shaped profile the UI expects from:
   *   public.profiles + own public.attempts + own public.mistake_vault.
   * Distinguishes not_found vs error so local progress is never overwritten
   * on a network failure, and never auto-selects an exam.
   */
  async fetchUserProfile(uid) {
    const client = sb();
    if (!client || !uid) return { status: 'not_found', data: null };
    try {
      const profileRes = await fetchProfile(uid);
      if (profileRes.status === 'error') return { status: 'error', data: null, error: profileRes.error };
      if (profileRes.status === 'not_found') return { status: 'not_found', data: null };

      const profile = profileRes.data;

      // Cloud XP is authoritative during hydration. In particular, never push
      // the device's whole local total here: it can include unverified synthetic
      // or starter-bank rewards. Those rewards must use their verified completion
      // path (or remain device-local) instead of bypassing source grading.
      const xp = Number(profile.total_xp) || 0;

      // Wave 2: range-paged reads (was silent .limit(500/1000) truncation).
      // A failed list degrades to [] just like the old `.data || []` path,
      // so profile hydration still succeeds with partial data.
      const pageOrEmpty = (promise) => promise.catch(() => []);
      const [attemptRows, mistakeRows, noteProgressRows] = await Promise.all([
        pageOrEmpty(fetchAllPages('attempts', 'id,test_id,status,score,max_score,accuracy,correct_count,wrong_count,unattempted_count,time_taken_sec,answers_json,completed_at,created_at,is_first_attempt,attempt_kind,client_attempt_id', {
          maxRows: 5000,
          applyQuery: (q) => q.eq('user_id', uid).eq('status', 'completed').order('completed_at', { ascending: false }).order('id', { ascending: false })
        })),
        pageOrEmpty(fetchAllPages('mistake_vault', 'question_key,test_id,exam_id,subject,chapter,question_snapshot,is_mastered,created_at', {
          maxRows: 5000,
          applyQuery: (q) => q.eq('user_id', uid).order('created_at', { ascending: false }).order('question_key', { ascending: false })
        })),
        pageOrEmpty(fetchAllPages('note_progress', 'note_id', {
          maxRows: 10000,
          applyQuery: (q) => q.eq('user_id', uid).order('note_id', { ascending: true })
        }))
      ]);

      const completedAttempts = attemptRows.map(mapAttemptRow);
      const savedMistakes = mistakeRows.map(mapMistakeRow);

      const revisedNotes = noteProgressRows.map((row) => row.note_id);

      const data = mapProfileRow(profile, { xp, completedAttempts, savedMistakes, revisedNotes });
      return { status: 'found', data };
    } catch (err) {
      logger.error('fetchUserProfile network error', err);
      return { status: 'error', data: null, error: err };
    }
  },

  /**
   * Cosmetic-only profile sync (own row, RLS profiles_update_own).
   * Writes selected_exam ONLY when truthy — a null value can never clobber an
   * existing choice during async hydration (no auto-selection, no overwrite).
   */
  async saveUserProfile(uid, profileData) {
    if (!uid) return false;
    const patch = {};
    const displayName = profileData?.user?.displayName || profileData?.user?.firstName;
    if (displayName) patch.full_name = String(displayName).slice(0, 120);
    if (profileData?.avatarId) patch.avatar_id = String(profileData.avatarId);
    if (profileData?.targetExamId) patch.selected_exam = String(profileData.targetExamId);
    if (Object.keys(patch).length === 0) return true;
    return saveProfilePatch(uid, patch);
  },

  /** Optional WhatsApp number from profile settings (own row only). */
  async saveWhatsAppNumber(uid, number) {
    if (!uid) return false;
    const clean = String(number || '').replace(/[^\d+\-\s()]/g, '').slice(0, 20);
    return saveProfilePatch(uid, { whatsapp_number: clean || null });
  },

  async recordUserLogin() {
    // Login analytics/identity fields are server-owned; no browser writes.
    return false;
  },

  async deleteUserAccountData(uid) {
    // Erasure is one own-user security-definer transaction. In particular, do
    // not use the cosmetic profile patch path to reset total_xp: direct profile
    // updates are not an XP reward path.
    const client = sb();
    if (!client || !uid) return false;
    try {
      const { data: sessionData } = await client.auth.getSession();
      if (sessionData?.session?.user?.id !== uid) return false;
      const { data, error } = await client.rpc('delete_my_account_data');
      if (error || data !== true) {
        if (error) logger.error('deleteUserAccountData failed', error.message);
        return false;
      }
      this.clearCatalogCache();
      return true;
    } catch (err) {
      logger.error('deleteUserAccountData failed', err);
      return false;
    }
  },

  // -------------------------------------------------- attempts & XP
  /**
   * Non-attempt rewards (note reads and mistake mastery) stay device-local.
   * Keep this legacy method as a no-op for older callers; cloud XP is changed
   * only by the verified attempt/reward transactions.
   */
  async awardXp(_delta) {
    return false;
  },

  /** Create (or reuse) an `in_progress` attempt row at test start — resume-safe. */
  async beginAttempt(testId) {
    const client = sb();
    if (!client || !isUuid(testId)) return null;
    try {
      const { data: sessionData } = await client.auth.getSession();
      const uid = sessionData?.session?.user?.id;
      if (!uid) return null;
      const existing = await client
        .from('attempts')
        .select('id')
        .eq('user_id', uid)
        .eq('test_id', testId)
        .eq('status', 'in_progress')
        .order('created_at', { ascending: false })
        .limit(1);
      if (existing.data && existing.data[0]) return existing.data[0].id;
      const inserted = await client
        .from('attempts')
        .insert({ user_id: uid, test_id: testId, status: 'in_progress' })
        .select('id')
        .maybeSingle();
      if (inserted.error) {
        logger.warn('beginAttempt insert failed', inserted.error.message);
        return null;
      }
      return inserted.data?.id || null;
    } catch (err) {
      logger.warn('beginAttempt fallback', err);
      return null;
    }
  },

  /**
   * Persist a finished attempt to `public.attempts` (status → completed) and
   * bump `profiles.total_xp`. Reuses the open in_progress row when present so
   * a crash-resumed session completes the same attempt.
   */
  async completeAttempt({
    attemptDbId = null,
    testId = null,
    attempt = null,
    earnedXp = 0,
    synthetic = false,
    expectedUid = null,
  } = {}) {
    const client = sb();
    if (!client || !attempt) return false;
    try {
      const { data: sessionData } = await client.auth.getSession();
      const uid = sessionData?.session?.user?.id;
      if (!uid || (expectedUid && uid !== expectedUid)) return false;

      const clientAttemptId = String(attempt.id || '').trim();
      if (!clientAttemptId || clientAttemptId.length > 200) return false;
      const xpDelta = Number(earnedXp);
      if (!Number.isFinite(xpDelta) || xpDelta < 0 || xpDelta > 10000) return false;
      const targetTestId = isUuid(testId || attempt.testId) ? (testId || attempt.testId) : null;
      const syntheticAttempt = synthetic === true || (
        !targetTestId && !attemptDbId
        && /^(custom-|weak-drill-|mistakes-practice)/.test(String(testId || attempt.testId || ''))
      );
      if (!syntheticAttempt && !targetTestId && !attemptDbId) return false;

      const attemptKind = ['official', 'reattempt', 'practice', 'sprint', 'mistake_drill'].includes(attempt.attemptKind)
        ? attempt.attemptKind : 'official';
      const timeTakenSec = Number(attempt.timeTakenSec) || Number(
        attempt.avgTimeSec ? attempt.avgTimeSec * (Number(attempt.correct || 0) + Number(attempt.wrong || 0) + Number(attempt.skipped || 0)) : 0
      ) || 0;
      const answersJson = {
        clientId: clientAttemptId,
        answers: attempt.answers || {},
        questionTimes: attempt.questionTimes || {},
        testTitle: attempt.testTitle || null,
        examId: attempt.examId || null,
        subject: attempt.subject || null,
        topic: attempt.topic || null,
        marksPositive: attempt.marksPositive ?? null,
        marksNegative: attempt.marksNegative ?? null,
        scorePct: attempt.scorePct ?? null,
        avgTimeSec: attempt.avgTimeSec ?? null,
        tabSwitchCount: attempt.tabSwitchCount || 0,
        attemptKind,
        isFirstAttempt: attempt.isFirstAttempt === true,
        bookmarkedQuestions: Array.isArray(attempt.bookmarkedQuestions) ? attempt.bookmarkedQuestions : [],
        markedQuestions: Array.isArray(attempt.markedQuestions) ? attempt.markedQuestions : []
      };

      // The database transaction is the confirmation boundary. In particular,
      // do not fall back to separate attempt and XP writes after an RPC error:
      // a retry could otherwise award XP twice or acknowledge a partial save.
      // Synthetic rewards use a separate verified-source RPC; the browser's XP
      // amount is never accepted as proof for those drills.
      const syntheticSources = Array.isArray(attempt.questionSources) ? attempt.questionSources : null;
      if (syntheticAttempt && (!syntheticSources || syntheticSources.length === 0)) return false;
      const result = syntheticAttempt
        ? await client.rpc('complete_synthetic_attempt_verified', {
            p_client_attempt_id: clientAttemptId,
            p_attempt_json: {
              testId: String(testId || attempt.testId || ''),
              answers: attempt.answers || {},
              questionSources: syntheticSources,
            },
          })
        : await client.rpc('complete_test_attempt', {
            p_test_id: targetTestId,
            p_attempt_db_id: isUuid(attemptDbId) ? attemptDbId : null,
            p_client_attempt_id: clientAttemptId,
            p_answers_json: answersJson,
            // Deprecated compatibility argument. The server derives XP from
            // the graded attempt and never trusts a browser amount.
            p_earned_xp: 0,
            p_attempt_kind: attemptKind,
            p_time_taken_sec: Math.max(0, Math.round(timeTakenSec)),
          });
      if (result.error) {
        logger.error('completeAttempt save failed', result.error.message);
        return false;
      }
      if (!result.data || result.data.ok !== true) return false;
      return result.data;
    } catch (err) {
      logger.error('completeAttempt fallback', err);
      return false;
    }
  },

  /** Mirror a Mark-Revised toggle into `public.note_progress` (own rows). */
  async syncNoteProgress({ noteId = null, revised = true } = {}) {
    const client = sb();
    if (!client || !noteId) return false;
    try {
      const { data: sessionData } = await client.auth.getSession();
      const uid = sessionData?.session?.user?.id;
      if (!uid) return false;
      if (revised) {
        const { error } = await client.from('note_progress').upsert(
          { user_id: uid, note_id: noteId }, { onConflict: 'user_id,note_id' });
        if (error) { logger.error('syncNoteProgress upsert failed', error.message); return false; }
      } else {
        const { error } = await client.from('note_progress').delete()
          .eq('user_id', uid).eq('note_id', noteId);
        if (error) { logger.error('syncNoteProgress delete failed', error.message); return false; }
      }
      return true;
    } catch (err) {
      logger.error('syncNoteProgress fallback', err);
      return false;
    }
  },

  /** Mirror a Mistake Vault toggle into `public.mistake_vault` (own rows only). */
  async syncMistake({ add = true, key = null, testId = null, examId = null, subject = null, topic = null, question = null } = {}) {
    const client = sb();
    if (!client || !key) return false;
    try {
      const { data: sessionData } = await client.auth.getSession();
      const uid = sessionData?.session?.user?.id;
      if (!uid) return false;
      if (!add) {
        const { error } = await client.from('mistake_vault').delete().eq('user_id', uid).eq('question_key', key);
        if (error) {
          logger.error('syncMistake remove failed', error.message);
          return false;
        }
        return true;
      }
      const row = {
        user_id: uid,
        test_id: isUuid(testId) ? testId : null,
        question_key: String(key),
        exam_id: String(examId || 'unknown'),
        subject: subject || null,
        chapter: topic || subject || null,
        question_snapshot: question || {},
        is_mastered: false
      };
      const { error } = await client
        .from('mistake_vault')
        .upsert(row, { onConflict: 'user_id,question_key' });
      if (error) {
        logger.error('syncMistake upsert failed', error.message);
        return false;
      }
      return true;
    } catch (err) {
      logger.error('syncMistake fallback', err);
      return false;
    }
  },

  // -------------------------------------------------- leaderboard (RPC)
  async fetchLeaderboard() {
    const client = sb();
    if (!client) return null;
    try {
      const { data, error } = await client.rpc('get_leaderboard', { exam_filter: null, max_rows: 50 });
      if (error) throw error;
      return (data || []).map((r) => ({
        id: r.user_id,
        uid: r.user_id,
        name: r.full_name,
        fullName: r.full_name,
        photoURL: '',
        avatarId: r.avatar_id || 'avatar_1',
        avatar_id: r.avatar_id || 'avatar_1',
        xp: Number(r.total_xp) || 0,
        targetExam: r.selected_exam || null,
        testsCompleted: Number(r.tests_completed) || 0
      }));
    } catch (err) {
      logger.warn('fetchLeaderboard fallback', err);
      return null;
    }
  },

  // -------------------------------------------------- attempted-test solutions
  /**
   * Solutions are available to the owner of a completed attempt even when the
   * original paper now requires a Pass. The RPC checks auth.uid(), attempt
   * ownership and completion server-side; it never exposes another user's work.
   */
  async fetchAttemptSolutions(testId, attemptDbId = null, clientAttemptId = null) {
    const client = sb();
    if (!client || !isUuid(testId)) return null;
    try {
      const useExactAttempt = isUuid(attemptDbId);
      const cleanClientId = String(clientAttemptId || '').trim();
      const useExactClientAttempt = !useExactAttempt && cleanClientId.length > 0;
      const rpcName = useExactAttempt
        ? 'get_attempt_solutions_for_attempt'
        : useExactClientAttempt
          ? 'get_attempt_solutions_for_client_attempt'
          : 'get_attempt_solutions';
      const params = useExactAttempt
        ? { p_attempt_id: attemptDbId }
        : useExactClientAttempt
          ? { p_client_attempt_id: cleanClientId }
          : { p_test_id: testId };
      const { data, error } = await client.rpc(rpcName, params);
      if (error) {
        logger.warn('fetchAttemptSolutions unavailable', error.message);
        return null;
      }
      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.questions)) return data.questions;
      return null;
    } catch (err) {
      logger.warn('fetchAttemptSolutions fallback', err?.message || err);
      return null;
    }
  },

  // -------------------------------------------------- current test metadata
  /** Re-read only the access/publication columns before using embedded questions. */
  async fetchCurrentTestMetadata(testId, isCurrent = null) {
    const client = sb();
    if (!client || !isUuid(testId)) return null;
    const writeGeneration = getCacheWriteGeneration();
    const canCommit = () => writeGeneration === getCacheWriteGeneration()
      && (typeof isCurrent !== 'function' || isCurrent());
    try {
      const { data, error } = await client
        .from('tests')
        .select('id,is_free,is_published')
        .eq('id', testId)
        .maybeSingle();
      if (!canCommit() || error || !data) return null;
      if (data.is_published !== true || typeof data.is_free !== 'boolean') return null;
      return { id: data.id, is_free: data.is_free, is_published: data.is_published };
    } catch {
      return null;
    }
  },

  // -------------------------------------------------- test payloads (on demand)
  /**
   * Versioned payload load: check `test_payload_${id}` in IndexedDB first;
   * only when `version` differs do we hit `public.test_payloads`.
   */
  async fetchTestQuestions(
    testId,
    version = 'latest',
    _publicPath = null,
    cacheScope = null,
    test = null,
    isCurrent = null,
    options = {},
  ) {
    const writeGeneration = getCacheWriteGeneration();
    const canCommit = () => writeGeneration === getCacheWriteGeneration()
      && (typeof isCurrent !== 'function' || isCurrent());
    if (!canCommit()) return null;
    const client = sb();
    if (!client || !testId) return null;
    const adminDraft = options?.admin === true;
    // Student callers must provide both a settled scope and the source row.
    // An unscoped call is reserved for the explicit Owner Studio admin path;
    // RLS, not a browser-supplied admin boolean, remains the final authority.
    if (!adminDraft && (!test || !cacheScope)) return null;
    if (!adminDraft && typeof test.is_free !== 'boolean') return null;
    if (!adminDraft && test.is_published !== true) return null;
    const versionKey = String(version || 'latest');
    const paidScope = scopeAllowsPaid(cacheScope);
    if (!adminDraft && test.is_free === false && !paidScope) return null;

    try {
      let currentTest = test;
      if (!adminDraft) {
        // Re-read the row before using even a free cached payload. A flag flip
        // from free to paid must invalidate an old cache immediately.
        const metadata = await client
          .from('tests')
          .select('id,is_free,is_published')
          .eq('id', testId)
          .maybeSingle();
        if (!canCommit()) return null;
        if (metadata.error || !metadata.data) return null;
        currentTest = { ...test, ...metadata.data };
        if (currentTest.is_published !== true || typeof currentTest.is_free !== 'boolean') return null;
      }
      const freeTest = currentTest?.is_free === true;
      if (!adminDraft && !freeTest && !paidScope) return null;
      // Paid payloads are never read from persistent cache. The payload query
      // below is the current Pass/free authorization check, including expiry.
      const cacheAllowed = !adminDraft && freeTest && Boolean(cacheScope);
      const cached = cacheAllowed && canCommit()
        ? await getCachedTestPayload(testId, versionKey, cacheScope, writeGeneration, canCommit)
        : null;
      if (!canCommit()) return null;
      if (Array.isArray(cached) && cached.length > 0) return cached;
      const { data, error } = await client
        .from('test_payloads')
        .select('questions_json')
        .eq('test_id', testId)
        .maybeSingle();
      if (!canCommit()) return null;
      if (error) {
        logger.error('fetchTestQuestions failed', error.message);
        return null;
      }
      const raw = data?.questions_json;
      const questions = Array.isArray(raw) ? raw : Array.isArray(raw?.questions) ? raw.questions : [];
      if (questions.length > 0) {
        if (cacheAllowed && canCommit()) {
          await setCachedTestPayload(testId, versionKey, questions, cacheScope, writeGeneration, canCommit);
        }
        return canCommit() ? questions : null;
      }
      return null;
    } catch (err) {
      if (!canCommit()) return null;
      logger.error('fetchTestQuestions fallback', err);
      return null;
    }
  },

  // -------------------------------------------------- admin: students & analytics
  async fetchAllUsers() {
    const client = sb();
    if (!client) return { status: 'error', users: [], error: 'Supabase not connected' };
    try {
      // Wave 2: server-side aggregation RPC (one round trip instead of
      // pulling profiles + every attempt into the browser). Falls back to
      // the legacy client aggregation below while the Wave 2 migration
      // (20261225_030) is not applied yet.
      const { data: rpcData, error: rpcError } = await client.rpc('get_admin_user_stats');
      if (!rpcError && Array.isArray(rpcData)) {
        const users = rpcData.map((p) => mapAdminUserRow(p, {
          tests: Number(p.tests_completed) || 0,
          solved: Number(p.total_solved) || 0
        }));
        return { status: 'ok', users, error: null };
      }
      const [profileRows, attemptRows] = await Promise.all([
        fetchAllPages('profiles', 'id,email,full_name,avatar_id,selected_exam,total_xp,pro_expires_at,referral_code,referred_by_code,role,free_referral_days_earned,created_at,updated_at'),
        fetchAllPages('attempts', 'user_id,status,correct_count,wrong_count')
      ]);

      const agg = new Map();
      attemptRows.forEach((a) => {
        if (a.status !== 'completed') return;
        let entry = agg.get(a.user_id);
        if (!entry) {
          entry = { tests: 0, solved: 0 };
          agg.set(a.user_id, entry);
        }
        entry.tests += 1;
        entry.solved += (Number(a.correct_count) || 0) + (Number(a.wrong_count) || 0);
      });

      const users = profileRows.map((p) => mapAdminUserRow(p, agg.get(p.id) || { tests: 0, solved: 0 }));

      return { status: 'ok', users, error: null };
    } catch (err) {
      const message = String(err?.message || err || 'Failed to fetch users');
      if (/permission|rls|row-level/i.test(message)) {
        return { status: 'permission_denied', users: [], error: 'RLS blocked the students listing for this account.' };
      }
      return { status: 'error', users: [], error: message };
    }
  },

  // -------------------------------------------------- admin: content management
  /**
   * Deploy/update a test: metadata → `public.tests`, questions →
   * `public.test_payloads`. Updating by slug auto-increments `version` so every
   * student's cached payload refetches automatically.
   * Returns the canonical mapped test row (server uuid id).
   */
  async saveTest(testObj) {
    const client = sb();
    if (!client) throw new Error('Supabase not connected');
    const questions = Array.isArray(testObj?.questions) ? testObj.questions : [];
    const slug = String(testObj.slug || testObj.id || '').trim();
    if (!slug) throw new Error('Test needs an id/slug before deploy.');

    const { data: existingRes, error: lookupError } = await client
      .from('tests')
      .select('id,version,is_published')
      .eq('slug', slug)
      .maybeSingle();
    if (lookupError) throw new Error(lookupError.message);

    const nextVersion = existingRes ? (Number(existingRes.version) || 1) + 1 : 1;
    const meta = {
      slug,
      title: String(testObj.title || slug),
      exam_id: String(testObj.exam_id || ''),
      category: String(testObj.category || 'Mock'),
      subject: testObj.subject ?? null,
      chapter: testObj.chapter ?? null,
      shift_label: testObj.shift_label ?? null,
      year: testObj.year != null ? Number(testObj.year) : null,
      duration_mins: Number(testObj.duration_mins || testObj.duration_minutes || 120),
      // Metadata-only updates must not reset the stored question count.
      ...(questions.length > 0 || !existingRes ? { total_questions: questions.length } : {}),
      positive_marks: Number(testObj.positive_marks ?? testObj.marks_positive ?? 1),
      negative_marks: Number(testObj.negative_marks ?? testObj.marks_negative ?? 0),
      sections_meta: Array.isArray(testObj.sections_meta) ? testObj.sections_meta : [],
      version: nextVersion,
      is_published: typeof testObj.is_published === 'boolean'
        ? testObj.is_published
        : (existingRes ? existingRes.is_published === true : false),
      // Phase 4: block ladder + freemium + benchmark (columns live since §8.1)
      content_type: testObj.content_type || (String(testObj.category || '') === 'PYQ'
        ? (testObj.pyq_type === 'subject_wise' ? 'pyq_subject' : 'pyq_full')
        : (testObj.mock_type === 'full' ? 'mock_full' : 'block')),
      block_number: typeof testObj.block_number === 'number' ? testObj.block_number
        : (() => { const m = String(testObj.id || slug).match(/[-_ ]set[-_ ]?(\d+)/i) || String(testObj.id || slug).match(/[-_ ]b(\d+)(?:[-_]|$)/i); return m ? Number(m[1]) : null; })(),
      paper: testObj.paper ?? null,
      track: testObj.track ?? null,
      // Preserve an existing legacy flag during metadata-only saves. New rows
      // still use the database's safe default when no flag was supplied.
      ...optionalFreeFlag(testObj.is_free),
      cutoff_benchmark: typeof testObj.cutoff_benchmark === 'number' ? testObj.cutoff_benchmark : null
    };

    let rowId;
    if (existingRes) {
      const { data: updated, error } = await client.from('tests').update(meta).eq('id', existingRes.id).select('*').maybeSingle();
      if (error) throw new Error(error.message);
      rowId = updated?.id || existingRes.id;
    } else {
      if (questions.length === 0) throw new Error('A new test needs at least one question.');
      const { data: inserted, error } = await client.from('tests').insert(meta).select('*').maybeSingle();
      if (error) throw new Error(error.message);
      rowId = inserted?.id;
    }
    if (!rowId) throw new Error('Test deploy did not return a row id.');

    // Payload upsert only when questions are present — metadata-only updates
    // (publish toggle, quick edit without loaded questions) never wipe content.
    if (questions.length > 0) {
      const { error: payloadError } = await client
        .from('test_payloads')
        .upsert({ test_id: rowId, questions_json: questions, updated_at: new Date().toISOString() });
      if (payloadError) throw new Error(payloadError.message);
    }

    this.clearCatalogCache();
    const { data: finalRow } = await client.from('tests').select('*').eq('id', rowId).maybeSingle();
    return mapTestRow(finalRow || { id: rowId, ...meta });
  },

  /** Unpublished content for Admin Studio (RLS only returns these rows to the owner). */
  async fetchDrafts() {
    const client = sb();
    if (!client) return { tests: [], notes: [] };
    const [tests, notes] = await Promise.all([
      fetchAllPages('tests', TEST_LIST_COLUMNS, { applyQuery: (q) => q.eq('is_published', false).order('id', { ascending: true }) }),
      fetchAllPages('notes', NOTE_COLUMNS, { applyQuery: (q) => q.eq('is_published', false).order('id', { ascending: true }) })
    ]);
    return { tests: tests.map(mapTestRow), notes: notes.map(mapNoteRow) };
  },

  async deleteTest(testId) {
    const client = sb();
    if (!client) throw new Error('Supabase not connected');
    const { error } = await client.from('tests').delete().eq('id', testId);
    if (error) throw new Error(error.message);
    this.clearCatalogCache();
    return true;
  },

  /** Deploy/update a short note; slug updates auto-increment `version`. */
  async saveNote(noteObj) {
    const client = sb();
    if (!client) throw new Error('Supabase not connected');
    const row = noteToRow(noteObj);
    if (!row.slug) throw new Error('Note needs an id/slug before deploy.');

    const { data: existingRes, error: lookupError } = await client
      .from('notes')
      .select('id,version,is_published,content_json')
      .eq('slug', row.slug)
      .maybeSingle();
    if (lookupError) throw new Error(lookupError.message);

    // A metadata-only edit must not silently publish a draft or unpublish a
    // live row when the caller omitted the publication flag.
    if (typeof noteObj.is_published !== 'boolean' && existingRes) {
      row.is_published = existingRes.is_published === true;
    }
    if (existingRes && !noteHasDocument(noteObj)) {
      // Metadata-only edits (for example Publish/Unpublish) must not erase the
      // stored document. Partial metadata fields are merged over that document.
      const priorContent = existingRes.content_json && typeof existingRes.content_json === 'object' && !Array.isArray(existingRes.content_json)
        ? existingRes.content_json
        : {};
      row.content_json = { ...priorContent, ...(row.content_json || {}) };
    }

    let rowId;
    if (existingRes) {
      row.version = (Number(existingRes.version) || 1) + 1;
      const { data: updated, error } = await client.from('notes').update(row).eq('id', existingRes.id).select('id').maybeSingle();
      if (error) throw new Error(error.message);
      rowId = updated?.id || existingRes.id;
    } else {
      const { data: inserted, error } = await client.from('notes').insert(row).select('id').maybeSingle();
      if (error) throw new Error(error.message);
      rowId = inserted?.id;
    }
    this.clearCatalogCache();
    // Version bumped → the notes signature changes → students refetch next load.
    return { ...noteObj, id: rowId, version: row.version, slug: row.slug };
  },

  /** Batch upsert Notes by unique slug and bump each row's content version. */
  async saveNotesBatch(notes = []) {
    const client = sb();
    if (!client) throw new Error('Supabase not connected');
    if (!Array.isArray(notes) || notes.length === 0) throw new Error('Provide at least one note to publish.');
    const rows = notes.map((note) => noteToRow(note));
    if (rows.some((row) => !row.slug || !row.exam_id || !row.subject || !row.chapter)) throw new Error('Every note needs an exam, subject, chapter and slug.');
    const slugs = rows.map((row) => row.slug);
    if (new Set(slugs).size !== slugs.length) throw new Error('Duplicate chapter slugs are not allowed in a bulk upload.');
    const { data: existing, error: lookupError } = await client.from('notes').select('slug,version,is_published,content_json').in('slug', slugs);
    if (lookupError) throw new Error(lookupError.message);
    const versions = new Map((existing || []).map((row) => [row.slug, Number(row.version) || 1]));
    const existingBySlug = new Map((existing || []).map((row) => [row.slug, row]));
    const timestamp = new Date().toISOString();
    const payload = rows.map((row, index) => {
      const prior = existingBySlug.get(row.slug);
      const preservePublished = typeof notes[index]?.is_published !== 'boolean' && prior;
      const preserveDocument = prior && !noteHasDocument(notes[index]);
      const priorContent = preserveDocument && prior.content_json && typeof prior.content_json === 'object' && !Array.isArray(prior.content_json)
        ? prior.content_json
        : {};
      return {
        ...row,
        ...(preservePublished ? { is_published: prior.is_published === true } : {}),
        ...(preserveDocument ? { content_json: { ...priorContent, ...(row.content_json || {}) } } : {}),
        version: versions.has(row.slug) ? versions.get(row.slug) + 1 : Number(row.version) || 1,
        updated_at: timestamp,
      };
    });
    const { data, error } = await client.from('notes').upsert(payload, { onConflict: 'slug' }).select(NOTE_COLUMNS);
    if (error) throw new Error(error.message);
    this.clearCatalogCache();
    return (data || []).map(mapNoteRow);
  },

  async deleteNote(noteId) {
    const client = sb();
    if (!client) throw new Error('Supabase not connected');
    const { error } = await client.from('notes').delete().eq('id', noteId);
    if (error) throw new Error(error.message);
    this.clearCatalogCache();
    return true;
  },

  /** Bulk starter-pack deploy (tests + notes). Exam statuses stay code-local. */
  async uploadStarterSeedPacks(_exams, tests = [], notes = []) {
    const failed = [];
    for (const t of tests || []) {
      try {
        // Starter-pack upload is also an explicit deploy action. Preserve an
        // explicit draft flag, but opt in when older seed JSON omitted it.
        await this.saveTest({
          ...t,
          is_published: t?.is_published === undefined ? true : t?.is_published === true,
        });
      } catch (err) {
        failed.push(`${t?.title || t?.id}: ${err?.message}`);
      }
    }
    for (const n of notes || []) {
      try {
        await this.saveNote({
          ...n,
          is_published: n?.is_published === undefined ? true : n?.is_published === true,
        });
      } catch (err) {
        failed.push(`${n?.title || n?.id}: ${err?.message}`);
      }
    }
    this.clearCatalogCache();
    if (failed.length > 0) {
      throw new Error(`${failed.length} item(s) were not uploaded. First: ${failed[0]}`);
    }
    return true;
  },

  /** Settings → Clear Offline Cache (IndexedDB + fallback entries). */
  async clearOfflineCache(isCurrent = null) {
    const valid = () => typeof isCurrent !== 'function' || isCurrent();
    if (!valid()) return false;
    const removed = await clearOfflineCache(isCurrent);
    // An old account's cleanup must not erase the next account's catalog or
    // referral state after the IndexedDB clear has finished.
    if (!valid()) return false;
    this.clearCatalogCache();
    try {
      window.localStorage.removeItem('rankvolt_exam_referral_v1');
    } catch {
      // ignore
    }
    return removed;
  }
};

export { authService, dbService };
export default { APP_CONFIG, authService, dbService };
