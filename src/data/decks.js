/**
 * RankVolt — flashcard decks data service (Phase 2).
 *
 * Reads `public.flashcard_decks` (draft migration §8.3 — applied only after
 * owner approval) with the versioned IndexedDB cache, exactly like test
 * payloads/notes. Until the migration runs the query errors → we degrade to
 * a clean empty state (never a crash, never fake cards).
 *
 * Mastery ('known' | 'again') is stored locally for now
 * (`rankvolt_flash_progress_v1`); server sync via `flashcard_progress`
 * lands with the same migration decision in Phase 3.
 */
import { getSupabase } from '../lib/supabase.ts';
import { idbGet, idbSet } from '../lib/idbCache.ts';

const PROGRESS_KEY = 'rankvolt_flash_progress_v1';
const DECK_CACHE_VERSION = 'v1';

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
    const cached = await idbGet(key);
    if (cached?.version === DECK_CACHE_VERSION && Array.isArray(cached.data)) {
      return cached.data;
    }
  } catch {
    // cache unavailable — fall through to network
  }
  const client = getSupabase();
  if (!client) return [];
  try {
    let query = client
      .from('flashcard_decks')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: true });
    if (examId) query = query.eq('exam_id', examId);
    const { data, error } = await query;
    if (error) return []; // table not migrated yet (by design, Phase 2)
    const decks = (data || []).map(mapDeckRow);
    try {
      await idbSet(key, DECK_CACHE_VERSION, decks);
    } catch {
      // best-effort cache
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

/** Card identity: deck slug + index (stable across versions of the same deck). */
export function cardKey(deck, index) {
  return `${deck?.slug || deck?.id || 'deck'}#${index}`;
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
    const { data, error } = await client
      .from('flashcard_decks')
      .select('*')
      .order('exam_id', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) return [];
    return (data || []).map(mapDeckRow);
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

/** Best-effort mirror of local mastery into flashcard_progress (own rows). */
export async function syncDeckProgress(deck, index, status) {
  const client = getSupabase();
  if (!client || !deck?.id) return false;
  try {
    const { data: sessionData } = await client.auth.getSession();
    const uid = sessionData?.session?.user?.id;
    if (!uid) return false;
    const { error } = await client.from('flashcard_progress').upsert(
      { user_id: uid, deck_id: deck.id, card_key: cardKey(deck, index), status },
      { onConflict: 'user_id,deck_id,card_key' }
    );
    return !error;
  } catch {
    return false;
  }
}
