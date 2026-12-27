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
  testsError: false,
  noteBodyError: false,
  profileResult: { status: 'not_found', data: null },
  saveProfilePatch: vi.fn(async () => true),
  rpc: vi.fn(),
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
        if (table === 'tests' && h.testsError) return { data: null, error: { message: 'tests offline' } };
        if (table === 'notes' && state.columns.includes('content_json') && h.noteBodyError) {
          return { data: null, error: { message: 'note bodies offline' } };
        }
        h.rangeStarted?.();
        if (h.rangeGate) await h.rangeGate;
        let rows = table === 'tests'
          ? h.testsRows
          : table === 'notes' || table === 'notes_catalog'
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
        if (table === 'tests') {
          const testId = state.filters.find(([field]) => field === 'id')?.[1];
          const row = h.testsRows.find((item) => item.id === testId);
          return {
            data: row ? { id: row.id, is_free: row.is_free, is_published: row.is_published !== false } : null,
            error: null,
          };
        }
        const testId = state.filters.find(([field]) => field === 'test_id')?.[1];
        const row = h.payloadRows.find((item) => item.test_id === testId);
        return { data: row ? { questions_json: row.questions_json } : null, error: null };
      },
    };
    return query;
  };
  const client = {
    from: (table) => makeQuery(table),
    auth: { getSession: vi.fn(async () => ({ data: { session: { user: { id: 'user-a' } } } })) },
    rpc: (...args) => h.rpc(...args),
  };
  return {
    getSupabase: () => client,
    initializeAuth: vi.fn(async () => ({ session: null, error: null })),
    signInWithGoogle: vi.fn(),
    signInWithGoogleIdToken: vi.fn(),
    getAuthSession: vi.fn(async () => ({ session: null })),
    getAccessToken: vi.fn(async () => null),
    onAuthStateChange: vi.fn(() => () => {}),
    signOut: vi.fn(async () => {}),
    fetchProfile: vi.fn(async () => h.profileResult),
    saveProfilePatch: (...args) => h.saveProfilePatch(...args),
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
import { addProfileXp } from '../src/lib/supabase';
import { invalidateCacheWrites } from '../src/services/cacheGeneration.js';

const restrictedScope = 'user-a:ready:restricted:manual_upi';
const passScope = 'user-a:ready:unlocked:manual_upi';
const freeNoteMeta = { id: 'free-note', version: 1, is_free: true, is_published: true, chapter: '1' };
const paidNoteMeta = { id: 'paid-note', version: 1, is_free: false, is_published: true, chapter: '6' };
const freeNote = { ...freeNoteMeta, content_json: { body: 'free body' } };
const paidNote = { ...paidNoteMeta, content_json: { body: 'paid body' } };

beforeEach(() => {
  h.testsRows = [
    { id: 'test-1', is_free: true, is_published: true },
    { id: 'free-test', is_free: true, is_published: true },
    { id: 'paid-test', is_free: false, is_published: true },
    { id: 'draft-test', is_free: true, is_published: false },
  ];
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
  h.testsError = false;
  h.noteBodyError = false;
  h.profileResult = { status: 'not_found', data: null };
  h.saveProfilePatch.mockReset();
  h.saveProfilePatch.mockResolvedValue(true);
  h.rpc.mockReset();
  vi.mocked(addProfileXp).mockClear();
  h.rpc.mockResolvedValue({ data: { ok: true, xp_granted: 50, total_xp: 100, already_completed: false }, error: null });
  window.localStorage.clear();
});

describe('access-aware catalog and payload reads', () => {
  it('requests note bodies only for notes allowed by the restricted scope', async () => {
    const result = await dbService.fetchCatalog({ cacheScope: restrictedScope });

    expect(result.notes.map((note) => note.id)).toEqual(['free-note', 'paid-note']);
    expect(result.notes[0].body).toBe('free body');
    expect(result.notes[1].body).toBeUndefined();
    expect(result.notes[1].content_json).toBeUndefined();
    const bodyQuery = h.queries.find((query) => query.table === 'notes' && query.columns.includes('content_json'));
    expect(bodyQuery.ids).toEqual(['free-note']);
    expect(h.queries.some((query) => query.table === 'notes_catalog')).toBe(true);
    expect(h.noteCacheWrites[0].scope).toBe(restrictedScope);
  });

  it('does not reuse a cached paid note body while keeping its metadata visible', async () => {
    h.noteCache.set(restrictedScope, {
      signature: 'free-note@1@free@published|paid-note@1@paid@published',
      data: [freeNote, paidNote],
    });

    const result = await dbService.fetchCatalog({ cacheScope: restrictedScope });

    expect(result.notes.map((note) => note.id)).toEqual(['free-note', 'paid-note']);
    expect(result.notes[1].body).toBeUndefined();
    const bodyQuery = h.queries.find((query) => query.table === 'notes' && query.columns.includes('content_json'));
    expect(bodyQuery.ids).toEqual(['free-note']);
  });

  it('fails closed to metadata when a note body read fails', async () => {
    h.noteCache.set(restrictedScope, {
      signature: 'free-note@1@free@published|paid-note@1@paid@published',
      data: [freeNote, paidNote],
    });
    h.noteBodyError = true;

    const result = await dbService.fetchCatalog({ cacheScope: restrictedScope });

    expect(result.notes.map((note) => note.id)).toEqual(['free-note', 'paid-note']);
    expect(result.notes.every((note) => note.body === undefined)).toBe(true);
    const bodyQuery = h.queries.find((query) => query.table === 'notes' && query.columns.includes('content_json'));
    expect(bodyQuery.ids).toEqual(['free-note']);
  });

  it('reuses a complete scoped note cache without another body query', async () => {
    await dbService.fetchCatalog({ cacheScope: restrictedScope });
    h.queries = [];

    const result = await dbService.fetchCatalog({ cacheScope: restrictedScope });
    expect(result.notes.map((note) => note.id)).toEqual(['free-note', 'paid-note']);
    expect(result.notes[1].body).toBeUndefined();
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

    const result = await dbService.fetchTestQuestions('paid-test', '1', null, restrictedScope, { id: 'paid-test', is_free: false, is_published: true });
    expect(result).toBeNull();
    expect(h.payloadCacheReads).toHaveLength(0);
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(false);
  });

  it('reuses free questions only in their matching account/access scope', async () => {
    h.payloadCache.set(`free-test:${restrictedScope}`, { version: '1', data: [{ id: 'free-q' }] });

    const result = await dbService.fetchTestQuestions('free-test', '1', null, restrictedScope, { id: 'free-test', is_free: true, is_published: true });
    expect(result).toEqual([{ id: 'free-q' }]);
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(false);
  });

  it('blocks unscoped paid reads and revalidates Pass payloads instead of using cache', async () => {
    const paidTest = { id: 'paid-test', is_free: false, is_published: true };
    expect(await dbService.fetchTestQuestions('paid-test', '1', null, null, paidTest)).toBeNull();
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(false);

    h.payloadCache.set(`paid-test:${passScope}`, { version: '1', data: [{ id: 'stale-paid-q' }] });
    h.payloadRows = [{ test_id: 'paid-test', questions_json: [{ id: 'paid-q' }] }];
    const result = await dbService.fetchTestQuestions('paid-test', '1', null, passScope, paidTest);
    expect(result).toEqual([{ id: 'paid-q' }]);
    expect(h.payloadCacheReads).toHaveLength(0);
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(true);
  });

  it('blocks explicit student drafts while preserving unscoped admin draft reads', async () => {
    const draft = { id: 'draft-test', is_free: true, is_published: false };
    h.payloadRows = [{ test_id: 'draft-test', questions_json: [{ id: 'draft-q' }] }];
    h.payloadCache.set(`draft-test:${restrictedScope}`, { version: '1', data: [{ id: 'cached-draft-q' }] });

    expect(await dbService.fetchTestQuestions('draft-test', '1', null, restrictedScope, draft)).toBeNull();
    expect(h.payloadCacheReads).toHaveLength(0);
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(false);

    // Owner Studio uses an explicit admin path for draft editing; the server
    // RLS policy remains the admin authorization boundary.
    expect(await dbService.fetchTestQuestions('draft-test', '1', null, null, draft, null, { admin: true })).toEqual([{ id: 'draft-q' }]);
  });

  it('fails closed when current row metadata is missing or a free flag flips to paid', async () => {
    const paidTest = { id: 'paid-test', is_free: false, is_published: true };
    h.payloadCache.set(`paid-test:${passScope}`, { version: '1', data: [{ id: 'stale-paid-q' }] });
    h.testsRows = h.testsRows.filter((row) => row.id !== 'paid-test');

    expect(await dbService.fetchTestQuestions('paid-test', '1', null, passScope, paidTest)).toBeNull();
    expect(h.payloadCacheReads).toHaveLength(0);
    expect(h.queries.some((query) => query.table === 'test_payloads')).toBe(false);

    h.testsRows = [{ id: 'free-test', is_free: false, is_published: true }];
    h.payloadCache.set(`free-test:${restrictedScope}`, { version: '1', data: [{ id: 'stale-free-q' }] });
    expect(await dbService.fetchTestQuestions('free-test', '1', null, restrictedScope, { id: 'free-test', is_free: true, is_published: true })).toBeNull();
    expect(h.payloadCacheReads).toHaveLength(0);
  });

  it('does not let a stale note alias override an explicit paid flag', async () => {
    h.noteMetaRows = [freeNoteMeta, { ...paidNoteMeta, isFree: true }];
    h.noteRows = [freeNote, { ...paidNote, isFree: true }];

    const result = await dbService.fetchCatalog({ cacheScope: restrictedScope });

    expect(result.notes.map((note) => note.id)).toEqual(['free-note', 'paid-note']);
    expect(result.notes[1].body).toBeUndefined();
    const bodyQuery = h.queries.find((query) => query.table === 'notes' && query.columns.includes('content_json'));
    expect(bodyQuery.ids).toEqual(['free-note']);
  });

  it('locks and strips document bodies from an unverified stale manifest', async () => {
    h.noteMetaRows = [{ ...freeNoteMeta, is_free: false }];
    h.manifests.set(restrictedScope, {
      tests: [{ id: 'paid-test', is_free: false, is_published: true, questions_json: [{ id: 'paid-q' }], question_json: [{ id: 'legacy-paid-q' }] }],
      notes: [{ ...freeNoteMeta, body: 'stale free body' }],
    });
    h.testsError = true;

    const result = await dbService.fetchCatalog({ cacheScope: restrictedScope });

    expect(result.fromCache).toBe(true);
    expect(result.tests[0].questions_json).toBeUndefined();
    expect(result.tests[0].question_json).toBeUndefined();
    expect(result.notes).toHaveLength(1);
    expect(result.notes[0].body).toBeUndefined();
    expect(result.notes[0].is_free).toBe(false);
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

describe('atomic attempt completion', () => {
  const testId = 'f12416d9-ad76-4ab2-875a-5d5b38393c12';
  const attemptDbId = '329ef141-9f8d-42e9-a3a6-aab4b77138e4';
  const makeAttempt = (id = 'att_1') => ({
    id,
    testId,
    answers: { q1: 0 },
    questionTimes: { q1: 4 },
    attemptKind: 'practice',
    timeTakenSec: 12,
  });

  it('uses the transactional RPC and returns its confirmed XP result', async () => {
    const result = await dbService.completeAttempt({
      testId,
      attemptDbId,
      attempt: makeAttempt(),
      earnedXp: 50,
    });

    expect(result).toMatchObject({ ok: true, xp_granted: 50, total_xp: 100 });
    expect(h.rpc).toHaveBeenCalledWith('complete_test_attempt', expect.objectContaining({
      p_test_id: testId,
      p_attempt_db_id: attemptDbId,
      p_client_attempt_id: 'att_1',
      p_earned_xp: 0,
      p_attempt_kind: 'practice',
      p_time_taken_sec: 12,
    }));
    expect(addProfileXp).not.toHaveBeenCalled();
  });

  it('rejects a completion when the authenticated identity changed', async () => {
    expect(await dbService.completeAttempt({
      testId,
      attemptDbId,
      attempt: makeAttempt(),
      earnedXp: 50,
      expectedUid: 'user-b',
    })).toBe(false);
    expect(h.rpc).not.toHaveBeenCalled();
    expect(addProfileXp).not.toHaveBeenCalled();
  });

  it('returns a duplicate confirmation without granting XP again', async () => {
    h.rpc.mockResolvedValue({
      data: { ok: true, attempt_id: attemptDbId, xp_granted: 50, total_xp: 100, already_completed: true },
      error: null,
    });

    const result = await dbService.completeAttempt({ testId, attempt: makeAttempt(), earnedXp: 50 });

    expect(result.already_completed).toBe(true);
    expect(result.xp_granted).toBe(50);
    expect(addProfileXp).not.toHaveBeenCalled();
  });

  it('keeps submission unconfirmed when the transactional RPC fails', async () => {
    h.rpc.mockResolvedValue({ data: null, error: { message: 'XP write failed' } });

    expect(await dbService.completeAttempt({ testId, attempt: makeAttempt(), earnedXp: 50 })).toBe(false);
    expect(addProfileXp).not.toHaveBeenCalled();
  });

  it('uses verified source payloads for synthetic drill rewards', async () => {
    const drillQuestionId = 'weak-drill-1__q1';
    await dbService.completeAttempt({
      testId: 'weak-drill-1',
      attempt: {
        ...makeAttempt('att_synthetic'),
        testId: 'weak-drill-1',
        answers: { [drillQuestionId]: 0 },
        questionSources: [{ id: drillQuestionId, sourceTestId: testId, sourceQuestionId: 'q1' }],
      },
      earnedXp: 20,
      synthetic: true,
    });

    expect(h.rpc).toHaveBeenCalledWith('complete_synthetic_attempt_verified', {
      p_client_attempt_id: 'att_synthetic',
      p_attempt_json: {
        testId: 'weak-drill-1',
        answers: { [drillQuestionId]: 0 },
        questionSources: [{ id: drillQuestionId, sourceTestId: testId, sourceQuestionId: 'q1' }],
      },
    });
    expect(addProfileXp).not.toHaveBeenCalled();
  });

  it('fails closed when a synthetic attempt has no source manifest', async () => {
    expect(await dbService.completeAttempt({
      testId: 'weak-drill-1',
      attempt: { ...makeAttempt('att_synthetic'), testId: 'weak-drill-1' },
      earnedXp: 20,
      synthetic: true,
    })).toBe(false);
    expect(h.rpc).not.toHaveBeenCalled();
  });
});

describe('profile and review boundaries', () => {
  it('hydrates cloud XP without uploading the device total', async () => {
    h.profileResult = {
      status: 'found',
      data: { id: 'user-a', email: 'student@example.com', total_xp: 125, badges: [] },
    };

    const result = await dbService.fetchUserProfile('user-a');

    expect(result.status).toBe('found');
    expect(result.data.xp).toBe(125);
    expect(h.saveProfilePatch).not.toHaveBeenCalled();
    expect(addProfileXp).not.toHaveBeenCalled();
  });

  it('uses atomic own-user erasure instead of direct XP/profile writes', async () => {
    h.rpc.mockResolvedValue({ data: true, error: null });

    expect(await dbService.deleteUserAccountData('user-a')).toBe(true);
    expect(h.rpc).toHaveBeenCalledWith('delete_my_account_data');
    expect(h.saveProfilePatch).not.toHaveBeenCalled();
  });

  it('uses exact client-attempt review for a local attempt id', async () => {
    h.rpc.mockResolvedValue({ data: [], error: null });
    const testId = 'f12416d9-ad76-4ab2-875a-5d5b38393c12';

    await dbService.fetchAttemptSolutions(testId, null, 'att_local_1');

    expect(h.rpc).toHaveBeenCalledWith('get_attempt_solutions_for_client_attempt', {
      p_client_attempt_id: 'att_local_1',
    });
  });

  it('keeps legacy non-attempt rewards off the cloud writer', async () => {
    expect(await dbService.awardXp(20)).toBe(false);
    expect(h.rpc).not.toHaveBeenCalled();
    expect(addProfileXp).not.toHaveBeenCalled();
  });
});
