import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const migration = readFileSync(
  path.resolve('supabase/migrations/20261226_010_protect_flashcard_deck_payloads.sql'),
  'utf8',
);
const visibleCatalogMigration = readFileSync(
  path.resolve('supabase/migrations/20261226_069_visible_freemium_catalog.sql'),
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

test('visible catalog views expose metadata but never note or card bodies', () => {
  const notesView = visibleCatalogMigration.match(/CREATE OR REPLACE VIEW public\.notes_catalog AS([\s\S]*?);/);
  const decksView = visibleCatalogMigration.match(/CREATE OR REPLACE VIEW public\.flashcard_decks_catalog AS([\s\S]*?);/);
  assert.ok(notesView);
  assert.ok(decksView);
  assert.doesNotMatch(notesView[1], /content_json|cards_json/);
  assert.doesNotMatch(decksView[1], /content_json|cards_json/);
  assert.match(visibleCatalogMigration, /GRANT SELECT ON public\.notes_catalog/);
  assert.match(visibleCatalogMigration, /GRANT SELECT ON public\.flashcard_decks_catalog/);
});

test('first-chapter and first-five designations use explicit persisted flags', () => {
  assert.match(visibleCatalogMigration, /t\.total_questions = 20/);
  assert.match(visibleCatalogMigration, /\('icg-cgcat', 'English', 'Reading Comprehension'\)/);
  assert.match(visibleCatalogMigration, /ORDER BY created_at ASC NULLS LAST, id ASC/);
  assert.match(visibleCatalogMigration, /r\.row_number <= 5/);
  assert.match(visibleCatalogMigration, /SET is_free = \(r\.row_number <= 5\)/);
  assert.match(visibleCatalogMigration, /public\.has_active_pass\(\)/);
});
