import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DRAFT_CHAPTER_REGISTRY } from '../src/core/syllabi.js';
import { ENGLISH_ONLY_PAPER_NOTE, SYLLABUS_SUMMARY } from '../src/core/exams.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const rows = (text) => text.split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
const numbered = (text) => rows(text).filter((r) => /^\d+$/.test(r[0]));
const registry = DRAFT_CHAPTER_REGISTRY.afcat.subjects.flatMap((s) => s.chapters.map((c) => ({ ...c, subject: s.name })));
const slugs = registry.map((c) => c.slug);
const FOLDER = 'content-engine/afcat';

test('AFCAT tracker and blueprint list every registry chapter once', () => {
  const tracker = numbered(read('docs/AFCAT-PROGRESS.md'));
  assert.deepEqual(tracker.map((r) => [r[1], r[2]]), registry.map((c) => [c.name, c.slug]));
  assert.ok(tracker.every((r) => r.length === 9 && r.slice(3).every((s) => ['-', 'draft', 'live'].includes(s))));
  const plan = numbered(read('docs/AFCAT-BLUEPRINT.md'));
  assert.deepEqual(plan.map((r) => r[2]).sort(), [...slugs].sort());
  assert.deepEqual(plan.map((r) => r[3]).join(''), plan.map((r) => r[3]).sort((a, b) => 'ABCS'.indexOf(a) - 'ABCS'.indexOf(b)).join(''));
});

test('every AFCAT chapter has cards for all four sets that add up to 20', () => {
  const cards = fs.readdirSync(new URL(`../${FOLDER}/subjects`, import.meta.url))
    .flatMap((f) => rows(read(`${FOLDER}/subjects/${f}`))).filter((r) => slugs.includes(r[0]));
  assert.deepEqual(cards.map((r) => r[0]).sort(), [...slugs].sort());
  for (const [slug, ...sets] of cards) {
    assert.equal(sets.length, 4, slug);
    assert.equal(new Set(sets).size, 4, slug);
    for (const card of sets) assert.equal(card.split('; ').reduce((sum, part) => sum + Number.parseInt(part, 10), 0), 20, `${slug}: ${card}`);
  }
});

test('AFCAT evidence covers each paper once and matches the blueprint counts', () => {
  const { papers } = JSON.parse(read(`${FOLDER}/evidence.json`));
  for (const p of papers) {
    assert.deepEqual(Object.values(p.chapters).flat().sort((a, b) => a - b), Array.from({ length: 100 }, (_, i) => i + 1), p.id);
    assert.ok(Object.keys(p.chapters).every((s) => slugs.includes(s)), p.id);
  }
  const counts = (source, slug) => papers.filter((p) => p.source === source).map((p) => (p.chapters[slug] || []).length).join('/');
  for (const r of numbered(read('docs/AFCAT-BLUEPRINT.md'))) {
    assert.deepEqual(r.slice(5, 8), ['response-sheet-copy', 'official', 'memory-based'].map((s) => counts(s, r[2])), r[2]);
  }
});

test('AFCAT workflow stays inside AFCAT and holds no question content', () => {
  const script = read('content-engine/afcat-next.mjs');
  assert.deepEqual(script.match(/writeFileSync\([^,]+/g), ['writeFileSync(root + TRACKER']);
  assert.match(script, /const TRACKER = 'docs\/AFCAT-PROGRESS\.md';/);
  for (const f of ['status', 'insert', 'verify', 'publish', 'audit']) {
    const sql = read(`${FOLDER}/sql/${f}.sql`);
    assert.match(sql, /'afcat'/, f);
    assert.doesNotMatch(sql, /icg/i, f);
    assert.doesNotMatch(sql, /\bDELETE\b|\bDROP\b|\bTRUNCATE\b/i, f);
  }
  assert.match(read(`${FOLDER}/sql/insert.sql`), /<QUESTIONS_JSON>/);
  assert.match(read(`${FOLDER}/sql/publish.sql`), /UPDATE public\.tests SET is_published=true\nWHERE exam_id='afcat'/);
  const files = fs.readdirSync(new URL(`../${FOLDER}`, import.meta.url), { recursive: true }).map(String);
  assert.ok(files.every((f) => !/correct_index"\s*:\s*[1-3]/.test(f.includes('.') ? read(`${FOLDER}/${f}`) : '')));
});

test('AFCAT shows 4 sets and the English-only notice; other exams keep their own set count', () => {
  assert.equal(SYLLABUS_SUMMARY.afcat.setsPerChapter, 4);
  assert.equal(SYLLABUS_SUMMARY['icg-cgcat'].setsPerChapter, 2);
  for (const id of ['aai-je-atc', 'upsc-cds', 'upsc-nda']) assert.equal(SYLLABUS_SUMMARY[id].setsPerChapter, undefined);
  assert.match(ENGLISH_ONLY_PAPER_NOTE.afcat, /AFCAT paper is in English only/);
});

test('AFCAT publication checks actual payload size, not just the catalog count', () => {
  const update = read(`${FOLDER}/sql/publish.sql`).split('UPDATE public.tests')[1];
  assert.match(update, /total_questions > 0/);
  assert.match(update, /content_type <> 'block' OR total_questions = 20/);
  assert.match(update, /content_type <> 'mock_full' OR total_questions = 100/);
  assert.match(update, /p.test_id=tests.id\s+AND jsonb_array_length\(p.questions_json\)=tests.total_questions/);
});
