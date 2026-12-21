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
