import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const migration = readFileSync(
  path.resolve('supabase/migrations/20261226_010_protect_flashcard_deck_payloads.sql'),
  'utf8',
);

test('flashcard deck RLS protects paid card bodies with the free/Pass rule', () => {
  assert.match(migration, /DROP POLICY IF EXISTS flashcard_decks_read_published/);
  assert.match(migration, /CREATE POLICY flashcard_decks_read_published/);
  assert.match(migration, /is_admin\(\)/);
  assert.match(migration, /is_published = true/);
  assert.match(migration, /is_free = true/);
  assert.match(migration, /public\.pass_mode\(\) = 'free_beta'/);
  assert.match(migration, /public\.has_active_pass\(\)/);
});
