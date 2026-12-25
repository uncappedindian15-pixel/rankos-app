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
import { idbGet, idbSet } from '../lib/idbCache.ts';

const PROGRESS_KEY = 'rankvolt_flash_progress_v1';
// v2: the v1 cache stored an empty list when the table had no rows yet and then
// served that [] forever, so a published deck never appeared. Empty lists are no
// longer cached, and a stale list older than the TTL is refetched.
const DECK_CACHE_VERSION = 'v2';
const DECK_CACHE_TTL_MS = 15 * 60 * 1000;
// Explicit deck columns (Wave 2: replaces select('*')). cards_json stays:
// the study screen reads deck.cards synchronously and decks are cached
// whole in IndexedDB for offline revision.
const DECK_COLUMNS = 'id,exam_id,slug,title,subject,category,cards_json,is_free,is_published,version';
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

function deckCacheKey(examId) {
  return `flashcard_decks_${examId || 'all'}`;
}

function mapDeckRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    exam_id: row.exam_id,
    title: row.title,
    subject: row.subject || null,
    category: row.category || 'formula',
    cards: Array.isArray(row.cards_json) ? row.cards_json : [],
    is_free: row.is_free === true,
    is_published: row.is_published !== false,
    version: row.version ?? 1,
  };
}

/** Published decks for an exam (IDB-cached). Returns [] when the table is absent. */
export async function fetchDecks(examId) {
  const key = deckCacheKey(examId);
  try {
    const fresh = usableDeckCache(await idbGet(key));
    if (fresh) return fresh;
  } catch {
    // cache unavailable — fall through to network
  }
  const client = getSupabase();
  if (!client) return [];
  try {
    // Range-paged (Wave 2): no silent truncation as deck counts grow.
    const rowsAll = [];
    for (let from = 0; ; from += DECK_PAGE_SIZE) {
      let query = client
        .from('flashcard_decks')
        .select(DECK_COLUMNS)
        .eq('is_published', true)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true });
      if (examId) query = query.eq('exam_id', examId);
      const { data, error } = await query.range(from, from + DECK_PAGE_SIZE - 1);
      if (error) return []; // table not migrated yet (by design, Phase 2)
      rowsAll.push(...(data || []));
      if (!data || data.length < DECK_PAGE_SIZE || rowsAll.length >= DECK_MAX_ROWS) break;
    }
    const decks = rowsAll.map(mapDeckRow);
    // Never cache an empty list: that is exactly how a live deck stayed invisible.
    if (decks.length > 0) {
      try {
        await idbSet(key, DECK_CACHE_VERSION, decks);
      } catch {
        // best-effort cache
      }
    }
    return decks;
  } catch {
    return [];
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
    is_free: deck.is_free === true,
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
