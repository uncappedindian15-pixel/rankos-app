import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  client: null,
  writes: [],
  existing: {},
}));

function makeClient() {
  const makeQuery = (table) => {
    const state = { operation: 'select', row: null, payload: null };
    const result = () => {
      if (state.operation === 'update' || state.operation === 'insert') {
        h.writes.push({ table, operation: state.operation, row: state.row });
        return { data: { id: h.existing[table]?.id || 'new-id' }, error: null };
      }
      if (state.operation === 'upsert') {
        h.writes.push({ table, operation: 'upsert', payload: state.payload });
        return { data: [], error: null };
      }
      return { data: h.existing[table] || null, error: null };
    };
    const query = {
      select() { return query; },
      eq() { return query; },
      in: async () => ({ data: h.existing[table] ? [h.existing[table]] : [], error: null }),
      maybeSingle: async () => result(),
      update(row) { state.operation = 'update'; state.row = row; return query; },
      insert(row) { state.operation = 'insert'; state.row = row; return query; },
      upsert(payload) { state.operation = 'upsert'; state.payload = payload; return query; },
      then(resolve, reject) { return Promise.resolve(result()).then(resolve, reject); },
    };
    return query;
  };
  return { from: (table) => makeQuery(table) };
}

const supabaseMock = vi.hoisted(() => () => ({
  getSupabase: () => h.client,
  initializeAuth: () => {},
  signInWithGoogle: () => {},
  signInWithGoogleIdToken: () => {},
  getAuthSession: () => {},
  getAccessToken: () => {},
  onAuthStateChange: () => () => {},
  signOut: () => {},
  fetchProfile: () => {},
  saveProfilePatch: () => {},
  setProfileXp: () => {},
  addProfileXp: () => {},
  isOwnerEmail: () => false,
  OWNER_EMAIL: 'owner@example.com',
}));

vi.mock('../src/lib/supabase', supabaseMock);
vi.mock('../src/lib/supabase.ts', supabaseMock);
vi.mock('../src/lib/idbCache', () => ({
  getCachedTestPayload: vi.fn(), setCachedTestPayload: vi.fn(),
  getCachedNotes: vi.fn(), setCachedNotes: vi.fn(),
  getCatalogManifest: vi.fn(), setCatalogManifest: vi.fn(), clearOfflineCache: vi.fn(),
}));
vi.mock('../src/lib/idbCache.ts', () => ({
  idbGet: vi.fn(), idbSet: vi.fn(), idbDel: vi.fn(),
}));

import { dbService } from '../src/services/backend.js';
import { saveDeck } from '../src/data/decks.js';

const noteDocument = { sections: [{ heading: { en: 'Heading', hi: 'शीर्षक' } }] };
const cards = [{ id: 'card-1', front: 'Front', back: 'Back' }];

beforeEach(() => {
  h.client = makeClient();
  h.writes = [];
  h.existing = {
    notes: {
      id: 'note-1', slug: 'note-slug', exam_id: 'afcat', subject: 'English', chapter: 'Grammar',
      title: 'Grammar', version: 2, is_published: true, is_free: true, content_json: noteDocument,
    },
    flashcard_decks: {
      id: 'deck-1', exam_id: 'afcat', slug: 'deck-slug', version: 2,
      is_published: true, is_free: true, cards_json: cards,
    },
  };
});

describe('metadata-only content writes preserve stored bodies', () => {
  it('keeps deck cards when only publication metadata changes', async () => {
    const result = await saveDeck({ exam_id: 'afcat', slug: 'deck-slug', title: 'Deck', is_published: false });
    expect(result.ok).toBe(true);
    expect(h.writes[0].row.cards_json).toEqual(cards);
    expect(h.writes[0].row.is_published).toBe(false);
  });

  it('keeps studio-only deck numbering out of the live row', async () => {
    const result = await saveDeck({
      exam_id: 'afcat', slug: 'deck-slug', title: 'Deck', deck_number: 7, cards,
    });
    expect(result.ok).toBe(true);
    expect(h.writes[0].row).not.toHaveProperty('deck_number');
    expect(h.writes[0].row).not.toHaveProperty('deckNumber');
  });

  it('keeps a note document for single and batch metadata updates', async () => {
    const metadata = {
      slug: 'note-slug', exam_id: 'afcat', subject: 'English', chapter: 'Grammar',
      title: 'Grammar', is_published: false,
    };
    await dbService.saveNote(metadata);
    await dbService.saveNotesBatch([metadata]);

    const single = h.writes.find((write) => write.operation === 'update');
    const batch = h.writes.find((write) => write.operation === 'upsert');
    expect(single.row.content_json).toEqual(noteDocument);
    expect(batch.payload[0].content_json).toEqual(noteDocument);
  });

  it('still replaces a body when a complete replacement is supplied', async () => {
    const replacement = [{ id: 'replacement' }];
    await saveDeck({ exam_id: 'afcat', slug: 'deck-slug', cards: replacement });
    await dbService.saveNote({
      slug: 'note-slug', exam_id: 'afcat', subject: 'English', chapter: 'Grammar',
      sections: [{ heading: { en: 'Replacement', hi: 'प्रतिस्थापन' } }],
    });

    expect(h.writes[0].row.cards_json).toEqual(replacement);
    expect(h.writes[1].row.content_json.sections[0].heading.en).toBe('Replacement');
  });
});
