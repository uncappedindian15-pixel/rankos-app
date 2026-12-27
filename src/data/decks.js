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
import { optionalFreeFlag } from '../core/pass.js';
import { getCacheWriteGeneration } from '../services/cacheGeneration.js';

const PROGRESS_KEY = 'rankvolt_flash_progress_v1';

function progressStorageKey(accountKey = '') {
  const account = String(accountKey || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  // Authenticated progress is namespaced by identity. The unscoped key remains
  // only for a genuinely logged-out local session and is cleared on auth changes.
  return account ? `${PROGRESS_KEY}:${account}` : PROGRESS_KEY;
}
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
  // This is only a cache/network hint, never proof of entitlement. Legacy beta
  // and owner labels are deliberately not accepted as paid-access evidence.
  return String(accessKey || '').toLowerCase() === 'pass' ? 'pass' : 'free';
}

function deckCacheKey(examId, accessKey = 'free', accountKey = '') {
  const safeAccess = normalizeDeckAccessKey(accessKey);
  const safeAccount = String(accountKey || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `flashcard_decks_${examId || 'all'}_${safeAccess}${safeAccount ? `_${safeAccount}` : ''}`;
}

/** Apply the student-facing access rule to both network and cached decks. */
function explicitlyFreeDeck(deck) {
  if (!deck || deck.is_published !== true) return false;
  if (typeof deck.is_free === 'boolean') return deck.is_free;
  // A normalized frontend alias is valid only when the canonical flag is
  // absent. Null/unknown database metadata must fail closed, not inherit it.
  return deck.is_free === undefined && deck.isFree === true;
}

function explicitlyFreeOfflineDeck(deck) {
  // Never reuse a stale paid body because an old cache contains only a derived
  // alias or lacks an explicit publication flag.
  return deck?.is_published === true && deck?.is_free === true;
}

export function filterDecksForAccess(decks, accessKey = 'free') {
  const list = (Array.isArray(decks) ? decks : []).filter((deck) => deck?.is_published === true);
  if (normalizeDeckAccessKey(accessKey) === 'pass') return list;
  // A missing flag is not proof of free access; in particular, legacy deck
  // numbering or the filtered array position must never unlock a card body.
  return list.filter(explicitlyFreeDeck);
}

// Paid listings remain visible, but their card bodies are never copied into
// an offline cache or returned by the offline fallback.
function metadataOnlyDeck(deck) {
  return {
    id: deck?.id,
    slug: deck?.slug,
    exam_id: deck?.exam_id,
    title: deck?.title,
    subject: deck?.subject || null,
    category: deck?.category || 'formula',
    ...(Number.isInteger(deck?.deck_number) ? { deck_number: deck.deck_number } : {}),
    is_free: deck?.is_free === true,
    is_published: deck?.is_published === true,
    version: deck?.version ?? 1,
    created_at: deck?.created_at,
    updated_at: deck?.updated_at,
    cards: [],
  };
}

function offlineDecks(decks) {
  // A network failure cannot revalidate a cached free flag. In particular, an
  // admin may have changed free -> paid while the device was offline. Never
  // turn that unverified cache into card-body access or a Free label; keep only
  // safe, locked metadata.
  return (Array.isArray(decks) ? decks : [])
    .filter((deck) => deck?.is_published === true)
    .map((deck) => ({ ...metadataOnlyDeck(deck), is_free: false }));
}

export function mapDeckRow(row) {
  const deckNumber = Number.isInteger(row.deck_number)
    ? row.deck_number
    : Number.isInteger(row.deckNumber) ? row.deckNumber : null;
  return {
    id: row.id,
    slug: row.slug,
    exam_id: row.exam_id,
    title: row.title,
    subject: row.subject || null,
    category: row.category || 'formula',
    cards: Array.isArray(row.cards_json) ? row.cards_json : [],
    // The live table has no deck_number column. Preserve it only when a caller
    // supplies it; never derive access from a post-RLS array index.
    ...(deckNumber ? { deck_number: deckNumber } : {}),
    // Missing metadata must fail closed; do not infer free access from a slug.
    is_free: typeof row.is_free === 'boolean' ? row.is_free : false,
    is_published: row.is_published === true,
    version: row.version ?? 1,
    created_at: row.created_at,
    updated_at: row.updated_at,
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
  } catch {
    // cache unavailable — use the network path below
  }
  const client = getSupabase();
  if (!client) {
    // Without a server revalidation, even a cached explicit-free row is only
    // metadata. Online reads may still reuse a validated free body below.
    return offlineDecks(cachedDecks);
  }

  try {
    // Revalidate metadata on every online read. The catalog view has no
    // cards_json column; base-table RLS remains the payload authority.
    const rowsAll = [];
    for (let from = 0; ; from += DECK_PAGE_SIZE) {
      let query = client
        .from('flashcard_decks_catalog')
        .select(DECK_META_COLUMNS)
        .eq('is_published', true)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true });
      if (examId) query = query.eq('exam_id', examId);
      const { data, error } = await query.range(from, from + DECK_PAGE_SIZE - 1);
      if (!canCommit()) return [];
      if (error) return offlineDecks(cachedDecks);
      rowsAll.push(...(data || []));
      if (!data || data.length < DECK_PAGE_SIZE || rowsAll.length >= DECK_MAX_ROWS) break;
    }

    const metadataDecks = rowsAll.map(mapDeckRow);
    // This list is for payload authorization only. The returned listing keeps
    // every published deck, including locked rows with an empty card array.
    const payloadDecks = filterDecksForAccess(metadataDecks, accessKey);
    const payloadDeckIds = new Set(payloadDecks.map((deck) => deck.id).filter(Boolean));
    const cachedById = new Map((cachedDecks || [])
      .filter(explicitlyFreeOfflineDeck)
      .map((deck) => [deck.id, deck]));
    const cardsById = new Map();
    const elevated = normalizeDeckAccessKey(accessKey) === 'pass';
    const payloadIds = payloadDecks.filter((deck) => {
      const cached = cachedById.get(deck.id);
      // An elevated cache was written under an earlier Pass state. It can only
      // be reused for explicitly free rows; otherwise require the server.
      if (!cached || elevated && !explicitlyFreeDeck(deck)) return true;
      return String(cached.version ?? 1) !== String(deck.version ?? 1)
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
        if (error) return metadataDecks.map(metadataOnlyDeck);
        payloadRows.push(...(data || []));
        if (!data || data.length < DECK_PAGE_SIZE || payloadRows.length >= DECK_MAX_ROWS) break;
      }
      payloadRows.forEach((row) => {
        cardsById.set(row.id, Array.isArray(row.cards_json) ? row.cards_json : []);
      });
    }

    const requestedPayloadIds = new Set(payloadIds);
    const decks = metadataDecks.map((deck) => {
      const cached = cachedById.get(deck.id);
      const allowed = payloadDeckIds.has(deck.id);
      const reuseCached = allowed && cached && explicitlyFreeOfflineDeck(deck)
        && !requestedPayloadIds.has(deck.id);
      return {
        ...deck,
        cards: reuseCached ? cached.cards : allowed ? (cardsById.get(deck.id) || []) : [],
      };
    });
    if (!canCommit()) return [];
    try {
      // Paid card bodies are never persisted, even in a Pass-scoped cache.
      // Paid metadata remains useful for the locked listing and offline shell.
      const cacheableDecks = decks.map((deck) => (
        explicitlyFreeOfflineDeck(deck) ? deck : metadataOnlyDeck(deck)
      ));
      if (cacheableDecks.length > 0) {
        await idbSet(key, DECK_CACHE_VERSION, cacheableDecks, writeGeneration);
      } else {
        // Do not leave an older non-empty cache behind after a successful
        // empty response.
        await idbDel(key, writeGeneration);
      }
    } catch {
      // best-effort cache
    }
    return canCommit() ? decks : [];
  } catch {
    return canCommit() ? offlineDecks(cachedDecks) : [];
  }
}

// ---------------------------------------------------------------------------
// Local mastery progress (server table sync arrives Phase 3)
// ---------------------------------------------------------------------------

export function loadFlashProgress(accountKey = '') {
  try {
    const raw = window.localStorage.getItem(progressStorageKey(accountKey));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveFlashProgress(progress, accountKey = '') {
  try {
    window.localStorage.setItem(progressStorageKey(accountKey), JSON.stringify(progress || {}));
  } catch {
    // storage blocked — progress stays in-memory for the session
  }
}

/** Remove only the current identity's local mirror (used during account cleanup). */
export function clearFlashProgress(accountKey = '') {
  try {
    window.localStorage.removeItem(progressStorageKey(accountKey));
  } catch {
    // storage may be unavailable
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
    cards_json: Array.isArray(deck.cards)
      ? deck.cards
      : (Array.isArray(deck.cards_json) ? deck.cards_json : []),
    ...optionalFreeFlag(deck.is_free),
    is_published: deck.is_published === true,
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
      .select('id,version,is_published,cards_json')
      .eq('exam_id', deck.exam_id)
      .eq('slug', deck.slug)
      .maybeSingle();
    const row = deckToRow({ ...deck, version: existing?.version }, { bumpVersion: Boolean(existing) });
    if (typeof deck.is_published !== 'boolean' && existing) {
      row.is_published = existing.is_published === true;
    }
    // A publish/free toggle often has metadata only. Keep the stored card
    // payload instead of replacing it with deckToRow's empty default.
    if (existing && !Array.isArray(deck.cards) && !Array.isArray(deck.cards_json)) {
      row.cards_json = Array.isArray(existing.cards_json) ? existing.cards_json : [];
    }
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
    // The cloud primary key is (user_id, deck_id, card_key), so card ids such
    // as c05 are already unique within a deck. Keep the existing cloud format;
    // the browser-only map uses cardKey(deckId, cardId) to separate decks.
    key = input.cardKey || input.cardId;
    state = input.status;
  } else {
    deckId = input?.id;
    key = cardKey(input, index);
  }
  // Tri-state: true = synced, false = write FAILED (caller rolls back
  // optimistic local progress), null = skipped (guest / no client —
  // local progress stands, no rollback).
  if (!deckId || !key || !['got_it', 'again', 'known'].includes(state)) return null;
  const client = getSupabase();
  if (!client) return null;
  try {
    const { data: sessionData } = await client.auth.getSession();
    const uid = sessionData?.session?.user?.id;
    if (!uid) return null;
    // If the identity changed while this write was in flight, do not let the
    // old screen write into the new account's progress table.
    if (input?.accountKey && uid !== input.accountKey) return null;
    const { error } = await client.from('flashcard_progress').upsert(
      {
        user_id: uid,
        deck_id: deckId,
        card_key: String(key),
        // The live CHECK constraint allows known/again, not the browser's
        // got_it label. Keep got_it locally and persist its cloud equivalent.
        status: state === 'got_it' ? 'known' : state,
      },
      { onConflict: 'user_id,deck_id,card_key' }
    );
    return !error;
  } catch {
    return false;
  }
}
