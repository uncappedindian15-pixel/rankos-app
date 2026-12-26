import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  rows: [],
  cache: new Map(),
  deleted: [],
  payloadRequests: [],
  rangeGate: null,
  rangeStarted: null,
}));

vi.mock('../src/lib/supabase.ts', () => ({
  getSupabase: () => ({
    from: () => ({
      select: (columns) => {
        const query = {
          ids: null,
          eq: () => query,
          order: () => query,
          in: (_field, ids) => {
            query.ids = ids;
            return query;
          },
          range: async () => {
            h.rangeStarted?.();
            if (h.rangeGate) await h.rangeGate;
            const rows = query.ids ? h.rows.filter((row) => query.ids.includes(row.id)) : h.rows;
            if (columns === 'id,cards_json') {
              h.payloadRequests.push(query.ids);
              return {
                data: rows.map((row) => ({ id: row.id, cards_json: row.cards_json })),
                error: null,
              };
            }
            return {
              data: rows.map(({ cards_json: _cards, ...metadata }) => metadata),
              error: null,
            };
          },
        };
        return query;
      },
    }),
  }),
}));

vi.mock('../src/lib/idbCache.ts', () => ({
  idbGet: async (key) => h.cache.get(key) || null,
  idbSet: async (key, version, data) => {
    h.cache.set(key, { version, data, cachedAt: Date.now() });
    return true;
  },
  idbDel: async (key) => {
    h.deleted.push(key);
    h.cache.delete(key);
  },
}));

import { fetchDecks } from '../src/data/decks.js';
import { invalidateCacheWrites } from '../src/services/cacheGeneration.js';

const freeDeck = { id: 'free', exam_id: 'exam', is_free: true, is_published: true, cards_json: [{ id: 'free-card' }] };
const paidDeck = { id: 'paid', exam_id: 'exam', is_free: false, is_published: true, cards_json: [{ id: 'paid-card' }] };

describe('deck payload cache access boundaries', () => {
  beforeEach(() => {
    h.rows = [freeDeck, paidDeck];
    h.cache = new Map();
    h.deleted = [];
    h.payloadRequests = [];
    h.rangeGate = null;
    h.rangeStarted = null;
  });

  it('caches free and Pass payloads under separate account/access keys', async () => {
    const free = await fetchDecks('exam', 'free', 'user-a');
    const pass = await fetchDecks('exam', 'pass', 'user-a');

    expect(free.map((deck) => deck.id)).toEqual(['free']);
    expect(free[0].cards).toEqual(freeDeck.cards_json);
    expect(pass.map((deck) => deck.id)).toEqual(['free', 'paid']);
    expect(pass[1].cards).toEqual(paidDeck.cards_json);
    expect(h.payloadRequests).toEqual([['free'], ['free', 'paid']]);
    const keys = [...h.cache.keys()];
    expect(keys).toHaveLength(2);
    expect(keys.some((key) => key.endsWith('_free_user-a'))).toBe(true);
    expect(keys.some((key) => key.endsWith('_pass_user-a'))).toBe(true);
    expect(h.cache.get(keys.find((key) => key.endsWith('_free_user-a'))).data).toHaveLength(1);
  });

  it('rejects a stale filtered-empty cache and reads the network instead', async () => {
    const key = 'flashcard_decks_exam_free_user-a';
    h.cache.set(key, {
      version: 'v3',
      cachedAt: Date.now(),
      data: [{ ...paidDeck, isFree: true, cards: paidDeck.cards_json, deck_number: 2 }],
    });
    h.rows = [freeDeck];

    const decks = await fetchDecks('exam', 'free', 'user-a');
    expect(decks.map((deck) => deck.id)).toEqual(['free']);
    expect(h.deleted).toContain(key);
    expect(h.payloadRequests).toEqual([['free']]);
  });

  it('revalidates access metadata instead of serving a stale free cache', async () => {
    await fetchDecks('exam', 'free', 'user-a');
    const replacement = { ...freeDeck, id: 'new-free', cards_json: [{ id: 'new-card' }] };
    h.rows = [{ ...freeDeck, is_free: false }, replacement];

    const decks = await fetchDecks('exam', 'free', 'user-a');
    expect(decks.map((deck) => deck.id)).toEqual(['new-free']);
    expect(decks[0].cards).toEqual(replacement.cards_json);
    expect(h.payloadRequests.at(-1)).toEqual(['new-free']);
  });

  it('deletes an old cache after a successful empty response', async () => {
    const key = 'flashcard_decks_exam_free_user-a';
    h.cache.set(key, {
      version: 'v3',
      cachedAt: Date.now() - 20 * 60 * 1000,
      data: [{ ...freeDeck, cards: freeDeck.cards_json }],
    });
    h.rows = [];

    expect(await fetchDecks('exam', 'free', 'user-a')).toEqual([]);
    expect(h.deleted).toContain(key);
    expect(h.cache.has(key)).toBe(false);
    expect(h.payloadRequests).toEqual([]);
  });

  it('drops a paused deck response after write invalidation', async () => {
    let release;
    let markStarted;
    h.rangeGate = new Promise((resolve) => { release = resolve; });
    h.rangeStarted = () => markStarted();
    const started = new Promise((resolve) => { markStarted = resolve; });

    const request = fetchDecks('exam', 'free', 'user-a');
    await started;
    invalidateCacheWrites();
    release();

    expect(await request).toEqual([]);
    expect(h.payloadRequests).toEqual([]);
    expect(h.cache.size).toBe(0);
  });
});
