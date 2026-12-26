import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  testsRows: [],
  noteMetaRows: [],
  noteRows: [],
  payloadRows: [],
  queries: [],
  noteCache: new Map(),
  noteCacheReads: [],
  noteCacheWrites: [],
  payloadCache: new Map(),
  payloadCacheReads: [],
  payloadCacheWrites: [],
  manifests: new Map(),
  rangeGate: null,
  rangeStarted: null,
}));

vi.mock('../src/lib/supabase', () => {
  const makeQuery = (table) => {
    const state = { table, columns: '', filters: [], ids: null };
    const query = {
      select(columns) {
        state.columns = columns;
        return query;
      },
      eq(field, value) {
        state.filters.push([field, value]);
        return query;
      },
      order() {
        return query;
      },
      in(field, values) {
        state.ids = values;
        return query;
      },
      range: async (from, to) => {
        h.queries.push({ ...state, filters: [...state.filters], ids: state.ids ? [...state.ids] : null });
        h.rangeStarted?.();
        if (h.rangeGate) await h.rangeGate;
        let rows = table === 'tests'
          ? h.testsRows
          : table === 'notes'
            ? (state.columns.includes('content_json') ? h.noteRows : h.noteMetaRows)
            : [];
        if (state.ids) rows = rows.filter((row) => state.ids.includes(row.id));
        state.filters.forEach(([field, value]) => {
          if (field === 'is_published') rows = rows.filter((row) => row.is_published !== false && value === true);
        });
        return { data: rows.slice(from, to + 1), error: null };
      },
      maybeSingle: async () => {
        h.queries.push({ ...state, filters: [...state.filters], ids: state.ids ? [...state.ids] : null });
        const testId = state.filters.find(([field]) => field === 'test_id')?.[1];
        const row = h.payloadRows.find((item) => item.test_id === testId);
        return { data: row ? { questions_json: row.questions_json } : null, error: null };
      },
    };
    return query;
  };
  const client = { from: (table) => makeQuery(table) };
  return {
    getSupabase: () => client,
    initializeAuth: vi.fn(async () => ({ session: null, error: null })),
    signInWithGoogle: vi.fn(),
    signInWithGoogleIdToken: vi.fn(),
    getAuthSession: vi.fn(async () => ({ session: null })),
    getAccessToken: vi.fn(async () => null),
    onAuthStateChange: vi.fn(() => () => {}),
    signOut: vi.fn(async () => {}),
    fetchProfile: vi.fn(async () => ({ status: 'not_found', data: null })),
    saveProfilePatch: vi.fn(async () => true),
    setProfileXp: vi.fn(async () => true),
    addProfileXp: vi.fn(async () => 0),
    isOwnerEmail: () => false,
    OWNER_EMAIL: 'owner@example.com',
  };
});

vi.mock('../src/lib/idbCache', () => ({
  getCachedTestPayload: async (testId, version, scope) => {
    h.payloadCacheReads.push({ testId, version, scope });
    const entry = h.payloadCache.get(`${testId}:${scope}`);
    return entry && String(entry.version) === String(version) ? entry.data : null;
  },
  setCachedTestPayload: async (testId, version, data, scope) => {
    h.payloadCacheWrites.push({ testId, version, scope });
    h.payloadCache.set(`${testId}:${scope}`, { version, data });
    return true;
  },
  getCachedNotes: async (signature, scope) => {
    h.noteCacheReads.push({ signature, scope });
    const entry = h.noteCache.get(scope);
    return entry && entry.signature === signature ? entry.data : null;
  },
  setCachedNotes: async (signature, data, scope) => {
    h.noteCacheWrites.push({ signature, data, scope });
    h.noteCache.set(scope, { signature, data });
    return true;
  },
  getCatalogManifest: async (scope) => h.manifests.get(scope) || null,
  setCatalogManifest: async (data, scope) => {
    h.manifests.set(scope, data);
    return true;
  },
  clearOfflineCache: async () => 0,
}));

import { dbService } from '../src/services/backend.js';
import { invalidateCacheWrites } from '../src/services/cacheGeneration.js';

const restrictedScope = 'user-a:ready:restricted:manual_upi';
const passScope = 'user-a:ready:unlocked:manual_upi';
const freeNoteMeta = { id: 'free-note', version: 1, is_free: true, is_published: true, chapter: '1' };
const paidNoteMeta = { id: 'paid-note', version: 1, is_free: false, is_published: true, chapter: '6' };
const freeNote = { ...freeNoteMeta, content_json: { body: 'free body' } };
const paidNote = { ...paidNoteMeta, content_json: { body: 'paid body' } };

beforeEach(() => {
  h.testsRows = [{ id: 'test-1', is_free: true, is_published: true }];
  h.noteMetaRows = [freeNoteMeta, paidNoteMeta];
  h.noteRows = [freeNote, paidNote];
  h.payloadRows = [];
  h.queries = [];
  h.noteCache = new Map();
  h.noteCacheReads = [];
  h.noteCacheWrites = [];
  h.payloadCache = new Map();
  h.payloadCacheReads = [];
  h.payloadCacheWrites = [];
  h.manifests = new Map();
  h.rangeGate = null;
  h.rangeStarted = null;
  window.localStorage.clear();
});

describe('access-aware catalog and payload reads', () => {
  it('requests note bodies only for notes allowed by the restricted scope', async () => {
    const result = await dbService.fetchCatalog({ cacheScope: restrictedScope });

    expect(result.notes.map((note) => note.id)).toEqual(['free-note']);
    const bodyQuery = h.queries.find((query) => query.table === 'notes' && query.columns.includes('content_json'));
    expect(bodyQuery.ids).toEqual(['free-note']);
    expect(h.noteCacheWrites[0].scope).toBe(restrictedScope);
  });

  it('reuses a complete scoped note cache without another body query', async () => {
    await dbService.fetchCatalog({ cacheScope: restrictedScope });
    h.queries = [];

    const result = await dbService.fetchCatalog({ cacheScope: restrictedScope });
    expect(result.notes.map((note) => note.id)).toEqual(['free-note']);
    expect(h.queries.some((query) => query.table === 'notes' && query.columns.includes('content_json'))).toBe(false);
  });

  it('does not reuse a note body cache when metadata is empty', async () => {
    h.noteMetaRows = [];
    h.noteRows = [];
    h.noteCache.set(restrictedScope, { signature: '', data: [freeNote] });

    const result = await dbService.fetchCatalog({ cacheScope: restrictedScope });
    expect(result.notes).toEqual([]);
    expect(h.queries.some((query) => query.table === 'notes' && query.columns.includes('content_json'))).toBe(false);
  });

  it('fails closed for paid questions in a restricted scope even with a cached payload', async () => {
    h.payloadCache.set(`paid-test:${restrictedScope}`, { version: '1', data: [{ id: 'paid-q' }] });

    const result = await dbService.fetchTestQuestions('paid-test', '1', null, restrictedScope, { id: 'paid-test', is_free: false });
    expect(result).toBeNull();
    expect(h.payloadCacheReads).toHaveLength(0);
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(false);
  });

  it('reuses free questions only in their matching account/access scope', async () => {
    h.payloadCache.set(`free-test:${restrictedScope}`, { version: '1', data: [{ id: 'free-q' }] });

    const result = await dbService.fetchTestQuestions('free-test', '1', null, restrictedScope, { id: 'free-test', is_free: true });
    expect(result).toEqual([{ id: 'free-q' }]);
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(false);
  });

  it('blocks an unscoped paid-payload request while allowing the same paper with Pass scope', async () => {
    const paidTest = { id: 'paid-test', is_free: false };
    expect(await dbService.fetchTestQuestions('paid-test', '1', null, null, paidTest)).toBeNull();
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(false);

    h.payloadCache.set(`paid-test:${passScope}`, { version: '1', data: [{ id: 'paid-q' }] });
    const result = await dbService.fetchTestQuestions('paid-test', '1', null, passScope, paidTest);
    expect(result).toEqual([{ id: 'paid-q' }]);
  });

  it('blocks explicit student drafts while preserving unscoped admin draft reads', async () => {
    const draft = { id: 'draft-test', is_free: true, is_published: false };
    h.payloadRows = [{ test_id: 'draft-test', questions_json: [{ id: 'draft-q' }] }];
    h.payloadCache.set(`draft-test:${restrictedScope}`, { version: '1', data: [{ id: 'cached-draft-q' }] });

    expect(await dbService.fetchTestQuestions('draft-test', '1', null, restrictedScope, draft)).toBeNull();
    expect(h.payloadCacheReads).toHaveLength(0);
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(false);

    // Owner Studio intentionally uses this unscoped path for draft editing;
    // the server RLS policy remains the admin authorization boundary.
    expect(await dbService.fetchTestQuestions('draft-test', '1')).toEqual([{ id: 'draft-q' }]);
  });

  it('drops a late catalog response without committing notes or manifests', async () => {
    let release;
    let markStarted;
    h.rangeGate = new Promise((resolve) => { release = resolve; });
    h.rangeStarted = () => markStarted();
    const started = new Promise((resolve) => { markStarted = resolve; });

    const request = dbService.fetchCatalog({ cacheScope: restrictedScope });
    await started;
    invalidateCacheWrites();
    release();

    expect(await request).toBeNull();
    expect(h.noteCacheWrites).toHaveLength(0);
    expect(h.manifests.size).toBe(0);
  });
});
