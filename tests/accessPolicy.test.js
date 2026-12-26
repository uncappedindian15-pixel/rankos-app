import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const migration = readFileSync(
  path.resolve('supabase/migrations/20261226_020_freemium_access.sql'),
  'utf8',
);

test('freemium RLS keeps metadata visible but protects paid question bodies', () => {
  assert.match(migration, /ADD COLUMN IF NOT EXISTS is_free boolean NOT NULL DEFAULT false/);
  assert.doesNotMatch(migration, /ALTER COLUMN is_free DROP NOT NULL/);
  assert.match(migration, /CREATE POLICY tests_select_published_or_admin/);
  assert.match(migration, /is_published = true OR public\.is_admin\(\)/);
  assert.match(migration, /CREATE POLICY payloads_select_published_or_admin/);
  assert.match(migration, /public\.test_is_free\(t\.is_free\)/);
  assert.match(migration, /public\.has_active_pass\(\)/);
  assert.doesNotMatch(migration, /pass_mode\(\)\s*=\s*'free_beta'/);
});

test('post-attempt solutions RPC requires the caller’s own completed attempt', () => {
  assert.match(migration, /CREATE OR REPLACE FUNCTION public\.get_attempt_solutions\(p_test_id uuid\)/);
  assert.match(migration, /user_id = auth\.uid\(\)/);
  assert.match(migration, /status = 'completed'/);
  assert.match(migration, /SECURITY DEFINER/);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.get_attempt_solutions\(uuid\) TO authenticated/);
});

test('free_beta is not a server-side paid-content bypass', () => {
  assert.match(migration, /free_beta is not an entitlement/);
  assert.doesNotMatch(migration, /OR public\.pass_mode\(\)/);
  const deckMigration = readFileSync(
    path.resolve('supabase/migrations/20261226_010_protect_flashcard_deck_payloads.sql'),
    'utf8',
  );
  const gradingMigration = readFileSync(
    path.resolve('supabase/migrations/20261222_server_grading_and_limits.sql'),
    'utf8',
  );
  assert.doesNotMatch(deckMigration, /pass_mode\(\)\s*=\s*'free_beta'/);
  assert.doesNotMatch(gradingMigration, /pass_mode\(\)\s*=\s*'free_beta'/);
});

test('attempt authorization happens before completion and first-attempt insertion is row-count based', () => {
  const accessCheck = migration.indexOf("RAISE EXCEPTION 'No access to this test.'");
  const completionBranch = migration.indexOf("IF NEW.status IS DISTINCT FROM 'completed' THEN");
  assert.ok(accessCheck >= 0 && completionBranch > accessCheck);
  assert.match(migration, /GET DIAGNOSTICS v_first_attempt_rows = ROW_COUNT/);
  assert.match(migration, /NEW\.is_first_attempt := v_first_attempt_rows = 1/);
  assert.match(migration, /TG_OP = 'INSERT' AND NEW\.user_id IS DISTINCT FROM auth\.uid\(\)/);
  assert.match(migration, /TG_OP = 'UPDATE' AND OLD\.user_id IS DISTINCT FROM auth\.uid\(\)/);
});

test('SQL free access is explicit-flag-only and never parses titles or slugs', () => {
  assert.match(migration, /SELECT COALESCE\(p_is_free, false\)/);
  assert.doesNotMatch(migration, /p_slug|p_title/);
  assert.doesNotMatch(migration, /full\[-_\]mock|official\[-_\]model/);
});

test('the live NOT NULL flags remain paid by default without a content backfill', () => {
  assert.match(migration, /is_free boolean NOT NULL DEFAULT false/);
  assert.doesNotMatch(migration, /UPDATE public\.tests|UPDATE public\.notes|UPDATE public\.flashcard_decks/);
});

test('grading rejects a missing end-user authentication instead of returning NEW', () => {
  const gradeStart = migration.indexOf('CREATE OR REPLACE FUNCTION public.grade_attempt()');
  assert.ok(gradeStart >= 0);
  const grade = migration.slice(gradeStart);
  assert.match(grade, /IF auth\.uid\(\) IS NULL THEN[\s\S]*?RAISE EXCEPTION 'Authentication required'/);
  assert.doesNotMatch(grade, /IF auth\.uid\(\) IS NULL THEN\s*RETURN NEW/);
});
