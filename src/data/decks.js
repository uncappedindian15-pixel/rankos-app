/**
 * RankVolt — flashcard decks data service (Phase 2+).
 *
 * Reads `public.flashcard_decks` (migration §8.3 applied — table live with RLS).
 * Published decks are fetched per exam with a versioned, TTL-bound IndexedDB
 * cache (15 min) exactly like test payloads/notes; an empty list is never
 * cached, so decks go live the moment the owner publishes them.
 *
 * Mastery ('known' | 'again') lives locally (`rankvolt_flash_progress_v1`)
 * and is mirrored best-effort into `flashcard_progress` per card flip.
 */
import { getSupabase } from '../lib/supabase.ts';
import { idbGet, idbSet, idbDel } from '../lib/idbCache.ts';
import { isContentFree, optionalFreeFlagForRecord } from '../core/pass.js';
import { getCacheWriteGeneration } from '../services/cacheGeneration.js';

const PROGRESS_KEY = 'rankvolt_flash_progress_v1';
// v3: empty lists are never cached, stale lists are refetched, and cache keys
// are separated by free/Pass access so one student's tier cannot populate another's.
const DECK_CACHE_VERSION = 'v3';
const DECK_CACHE_TTL_MS = 15 * 60 * 1000;
// Explicit deck columns (Wave 2: replaces select('*')). Student reads use
// metadata first and request cards_json only for decks allowed by the current
// free/Pass scope. Admin reads retain the full payload for editing.
const DECK_COLUMNS = 'id,exam_id,slug,title,subject,category,cards_json,is_free,is_published,version';
const DECK_META_COLUMNS = 'id,exam_id,slug,title,subject,category,is_free,is_published,version,created_at';
const DECK_PAYLOAD_COLUMNS = 'id,cards_json';
const DECK_PAGE_SIZE = 200;
const DECK_MAX_ROWS = 2000;

/** Cached deck list is usable only when it is v2, non-empty and fresh. */
function usableDeckCache(cached) {
  if (!cached || cached.version !== DECK_CACHE_VERSION) return null;
  if (!Array.isArray(cached.data) || cached.data.length === 0) return null;
  const at = Number(cached.cachedAt) || 0;
  if (!at || Date.now() - at > DECK_CACHE_TTL_MS) return null;
  return cached.data;
}

function normalizeDeckAccessKey(accessKey) {
  // Only an explicit elevated tier may receive paid card bodies. Unknown or
  // malformed values must fail closed to the free tier.
  return ['pass', 'owner', 'unlocked'].includes(String(accessKey || '').toLowerCase())
    ? 'pass'
    : 'free';
}

function deckCacheKey(examId, accessKey = 'free', accountKey = '') {
  const safeAccess = normalizeDeckAccessKey(accessKey);
  const safeAccount = String(accountKey || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `flashcard_decks_${examId || 'all'}_${safeAccess}${safeAccount ? `_${safeAccount}` : ''}`;
}

/** Apply the student-facing access rule to both network and cached decks. */
export function filterDecksForAccess(decks, accessKey = 'free') {
  const list = (Array.isArray(decks) ? decks : []).filter((deck) => deck?.is_published !== false);
  if (normalizeDeckAccessKey(accessKey) === 'pass') return list;
  return list.filter((deck) => {
    // Never invent a deck number from a filtered array position, slug, title,
    // or UI context. Only agreeing stable numeric aliases are legacy fallback;
    // malformed supplied metadata fails closed in pass.js.
    return isContentFree(deck, { contentType: 'deck', content_type: 'deck' });
  });
}

export function mapDeckRow(row) {
  const numberFields = ['deck_number', 'deckNumber'];
  const supplied = numberFields.filter((field) => (
    row[field] !== undefined && row[field] !== null && row[field] !== ''
  ));
  const numbers = supplied.map((field) => {
    const value = row[field];
    if (typeof value === 'boolean' || (typeof value !== 'number' && typeof value !== 'string')) return null;
    const number = Number(value);
    return Number.isInteger(number) && number > 0 ? number : null;
  });
  const consistent = supplied.length > 0 && numbers.every((value) => value !== null) && new Set(numbers).size === 1;
  const numberMetadata = consistent
    ? { deck_number: numbers[0] }
    : Object.fromEntries(supplied.map((field) => [field, row[field]]));
  return {
    id: row.id,
    slug: row.slug,
    exam_id: row.exam_id,
    title: row.title,
    subject: row.subject || null,
    category: row.category || 'formula',
    cards: Array.isArray(row.cards_json) ? row.cards_json : [],
    // The live table has no deck_number column. Preserve malformed/conflicting
    // supplied aliases too, so they cannot disappear before the access check.
    ...numberMetadata,
    // Absent metadata remains absent for stable numeric legacy fallback;
    // malformed or conflicting explicit aliases fail closed as paid.
    ...optionalFreeFlagForRecord(row),
    is_published: row.is_published !== false,
    version: row.version ?? 1,
  };
}

/** Published decks for an exam (IDB-cached). Returns [] when the table is absent. */
export async function fetchDecks(examId, accessKey = 'free', accountKey = '') {
  const writeGeneration = getCacheWriteGeneration();
  const canCommit = () => writeGeneration === getCacheWriteGeneration();
  if (!canCommit()) return [];
  const key = deckCacheKey(examId, accessKey, accountKey);
  let cachedDecks = null;
  try {
    cachedDecks = usableDeckCache(await idbGet(key, writeGeneration, canCommit));
    if (!canCommit()) return [];
    if (cachedDecks && filterDecksForAccess(cachedDecks, accessKey).length === 0) {
      await idbDel(key, writeGeneration);
      if (!canCommit()) return [];
      cachedDecks = null;
    }
  } catch {
    // cache unavailable — use the network path below
  }
  const client = getSupabase();
  if (!client) {
    return cachedDecks ? filterDecksForAccess(cachedDecks, accessKey) : [];
  }

  try {
    // Revalidate metadata on every online read. A cached free deck must not
    // remain readable after an admin changes it to paid within the cache TTL.
    // cards_json is deliberately absent from this query.
    const rowsAll = [];
    for (let from = 0; ; from += DECK_PAGE_SIZE) {
      let query = client
        .from('flashcard_decks')
        .select(DECK_META_COLUMNS)
        .eq('is_published', true)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true });
      if (examId) query = query.eq('exam_id', examId);
      const { data, error } = await query.range(from, from + DECK_PAGE_SIZE - 1);
      if (!canCommit()) return [];
      if (error) return cachedDecks ? filterDecksForAccess(cachedDecks, accessKey) : [];
      rowsAll.push(...(data || []));
      if (!data || data.length < DECK_PAGE_SIZE || rowsAll.length >= DECK_MAX_ROWS) break;
    }

    const metadataDecks = rowsAll.map(mapDeckRow);
    const accessibleDecks = filterDecksForAccess(metadataDecks, accessKey);
    const cachedById = new Map((cachedDecks || []).map((deck) => [deck.id, deck]));
    const cardsById = new Map();
    const payloadIds = accessibleDecks.filter((deck) => {
      const cached = cachedById.get(deck.id);
      return !cached
        || String(cached.version ?? 1) !== String(deck.version ?? 1)
        || cached.is_free !== deck.is_free
        || cached.is_published !== deck.is_published
        || !Array.isArray(cached.cards);
    }).map((deck) => deck.id).filter(Boolean);

    if (payloadIds.length > 0) {
      // Defense in depth while an older database policy is still in place:
      // only request card bodies for IDs that passed the current access rule.
      // RLS remains the authoritative enforcement point after migration.
      const payloadRows = [];
      for (let from = 0; ; from += DECK_PAGE_SIZE) {
        const { data, error } = await client
          .from('flashcard_decks')
          .select(DECK_PAYLOAD_COLUMNS)
          .in('id', payloadIds)
          .eq('is_published', true)
          .range(from, from + DECK_PAGE_SIZE - 1);
        if (!canCommit()) return [];
        if (error) return [];
        payloadRows.push(...(data || []));
        if (!data || data.length < DECK_PAGE_SIZE || payloadRows.length >= DECK_MAX_ROWS) break;
      }
      payloadRows.forEach((row) => {
        cardsById.set(row.id, Array.isArray(row.cards_json) ? row.cards_json : []);
      });
    }

    const payloadIdSet = new Set(payloadIds);
    const decks = accessibleDecks.map((deck) => {
      const cached = cachedById.get(deck.id);
      const reuseCached = cached && !payloadIdSet.has(deck.id);
      return {
        ...deck,
        cards: reuseCached ? cached.cards : (cardsById.get(deck.id) || []),
      };
    });
    if (!canCommit()) return [];
    try {
      if (decks.length > 0) {
        await idbSet(key, DECK_CACHE_VERSION, decks, writeGeneration);
      } else {
        // Do not leave an older non-empty cache behind after a successful
        // empty response (including a free user with only paid decks).
        await idbDel(key, writeGeneration);
      }
    } catch {
      // best-effort cache
    }
    return canCommit() ? decks : [];
  } catch {
    return canCommit() && cachedDecks ? filterDecksForAccess(cachedDecks, accessKey) : [];
  }
}

// ---------------------------------------------------------------------------
// Local mastery progress (server table sync arrives Phase 3)
// ---------------------------------------------------------------------------

export function loadFlashProgress() {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveFlashProgress(progress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress || {}));
  } catch {
    // storage blocked — progress stays in-memory for the session
  }
}

/** Card identity: deck id (or slug) + the card's own id — must be unique per deck,
 * because every deck numbers its cards c01, c02, … the same way. Accepts the deck
 * object, or the deck id/slug string the UI passes (e.g. cardKey(deck.id, card.id)). */
export function cardKey(deck, index) {
  const deckPart = typeof deck === 'string' ? deck : (deck?.slug || deck?.id || 'deck');
  return `${deckPart}#${index}`;
}

// ---------------------------------------------------------------------------
// Admin writes + server progress mirror (Phase 4; tables live since §8.3)
// ---------------------------------------------------------------------------

function deckToRow(deck, { bumpVersion = false } = {}) {
  return {
    exam_id: deck.exam_id,
    slug: deck.slug,
    title: deck.title,
    subject: deck.subject || null,
    category: ['formula', 'vocab', 'gk'].includes(deck.category) ? deck.category : 'formula',
    cards_json: Array.isArray(deck.cards) ? deck.cards : [],
    ...optionalFreeFlagForRecord(deck),
    is_published: deck.is_published !== false,
    ...(bumpVersion ? { version: (Number(deck.version) || 1) + 1 } : {}),
  };
}

/** Upsert a deck by (exam_id, slug). Returns { ok, error? }. */
export async function saveDeck(deck) {
  const client = getSupabase();
  if (!client || !deck?.slug || !deck?.exam_id) return { ok: false, error: 'Supabase unavailable or deck incomplete.' };
  try {
    const { data: existing } = await client
      .from('flashcard_decks')
      .select('id,version')
      .eq('exam_id', deck.exam_id)
      .eq('slug', deck.slug)
      .maybeSingle();
    const row = deckToRow({ ...deck, version: existing?.version }, { bumpVersion: Boolean(existing) });
    const { error } = existing
      ? await client.from('flashcard_decks').update(row).eq('id', existing.id)
      : await client.from('flashcard_decks').insert(row);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Save failed.' };
  }
}

/** Fetch ALL decks incl. unpublished (Admin manager). */
export async function fetchAllDecks() {
  const client = getSupabase();
  if (!client) return [];
  try {
    const rowsAll = [];
    for (let from = 0; ; from += DECK_PAGE_SIZE) {
      const { data, error } = await client
        .from('flashcard_decks')
        .select(DECK_COLUMNS)
        .order('exam_id', { ascending: true })
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .range(from, from + DECK_PAGE_SIZE - 1);
      if (error) return [];
      rowsAll.push(...(data || []));
      if (!data || data.length < DECK_PAGE_SIZE || rowsAll.length >= DECK_MAX_ROWS) break;
    }
    return rowsAll.map(mapDeckRow);
  } catch {
    return [];
  }
}

export async function setDeckPublished(deck, published) {
  return saveDeck({ ...deck, is_published: published });
}

export async function setDeckFree(deck, isFree) {
  return saveDeck({ ...deck, is_free: isFree });
}

export async function deleteDeck(deck) {
  const client = getSupabase();
  if (!client || !deck?.id) return { ok: false, error: 'Supabase unavailable.' };
  try {
    const { error } = await client.from('flashcard_decks').delete().eq('id', deck.id);
    return error ? { ok: false, error: error.message } : { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Delete failed.' };
  }
}

/**
 * Best-effort mirror of local mastery into flashcard_progress (own rows).
 * Accepts either `{ deckId, cardId, status }` (what the study screen sends) or
 * `(deck, cardKeyOrIndex, status)`; the old signature silently did nothing
 * because the caller passes one object.
 */
export async function syncDeckProgress(input, index, status) {
  let deckId = null;
  let key = null;
  let state = status;
  if (input && typeof input === 'object' && ('deckId' in input || 'cardId' in input)) {
    deckId = input.deckId;
    key = input.cardId;
    state = input.status;
  } else {
    deckId = input?.id;
    key = cardKey(input, index);
  }
  // Tri-state: true = synced, false = write FAILED (caller rolls back
  // optimistic local progress), null = skipped (guest / no client —
  // local progress stands, no rollback).
  if (!deckId || !key || !state) return null;
  const client = getSupabase();
  if (!client) return null;
  try {
    const { data: sessionData } = await client.auth.getSession();
    const uid = sessionData?.session?.user?.id;
    if (!uid) return null;
    const { error } = await client.from('flashcard_progress').upsert(
      { user_id: uid, deck_id: deckId, card_key: String(key), status: state },
      { onConflict: 'user_id,deck_id,card_key' }
    );
    return !error;
  } catch {
    return false;
  }
}
