import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EXAM_CHAPTER_REGISTRY } from '../src/core/syllabi.js';
import { SYLLABUS_SUMMARY, PAPERS, EXAMS } from '../src/core/exams.js';
import {
  EVIDENCE, SECTIONS, products, productSlots, chapterRows, allChapterRows, tierOf, sectionTotals, totalQuestions, letters,
} from '../content-engine/aatc/lib.mjs';
import {
  mockProducts, mockLetters, nextMockBatch, chapterProgress, SETS_PER_CHAPTER, QUESTIONS_PER_SET, MOCK_SUBJECT_ORDER,
} from '../content-engine/aatc/mock-lib.mjs';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const rows = (text) => text.split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
const FOLDER = 'content-engine/aatc';
const registry = EXAM_CHAPTER_REGISTRY['aai-je-atc'];
const registrySlugs = registry.subjects.flatMap((s) => s.chapters.map((c) => ({ slug: c.slug, subject: s.name })));
const computed = allChapterRows();
const allProducts = products();

test('AAI ATC is a live exam in the app registry and its paper is the one we write', () => {
  const exam = EXAMS.find((e) => e.id === 'aai-je-atc');
  assert.ok(exam, 'aai-je-atc missing from EXAMS');
  assert.equal(exam.category, 'Defence & Aviation');
  const paper = PAPERS['aai-je-atc'][0];
  assert.deepEqual([paper.questions, paper.minutes, paper.positive, paper.negative], [120, 120, 1, 0]);
  assert.equal(totalQuestions, 120);
  assert.equal(SYLLABUS_SUMMARY['aai-je-atc'].subjects.length, registry.subjects.length);
});

test('evidence covers the 13 shifts once and the tagged questions add up', () => {
  assert.equal(EVIDENCE.exam, 'aai-je-atc');
  assert.equal(EVIDENCE.papers.length, 13);
  assert.equal(new Set(EVIDENCE.papers.map((p) => p.id)).size, 13);
  assert.equal(EVIDENCE.corpus.papers, 13);
  assert.equal(EVIDENCE.corpus.questions, 13 * 120);
  for (const p of EVIDENCE.papers) {
    assert.ok(p.date && p.shift && p.cycle && p.provenance && p.confidence, p.id);
    assert.ok(EVIDENCE.sources.some((s) => s.id === p.provenance), `${p.id} has no source`);
  }
  for (const s of EVIDENCE.sources) {
    assert.ok(s.id && s.kind && s.confidence && s.use, s.id);
    assert.ok('opened' in s, `${s.id} must say whether we could open it`);
  }
  for (const section of SECTIONS.filter((s) => s.part === 'A')) {
    const { total } = sectionTotals(section.id);
    assert.equal(total, section.count * 13, `${section.id}: ${total} tagged of ${section.count * 13}`);
  }
  // Part B is 60 combined officially, so the tagging source counts 398 + 382 there, not 30 + 30.
  assert.equal(sectionTotals('physics').total + sectionTotals('maths').total, 60 * 13);
  assert.ok(EVIDENCE.signals.length >= 5 && EVIDENCE.gaps.length >= 4);
  for (const s of EVIDENCE.signals) assert.ok(s.statement && s.use && s.confidence, s.id);
});

test('slots add up to the real paper and never invent a chapter', () => {
  for (const section of SECTIONS) {
    const list = chapterRows(section.id);
    assert.equal(list.reduce((n, r) => n + r.slots, 0), section.count, section.id);
    for (const r of list) {
      assert.ok(r.slots >= 0 && Number.isInteger(r.slots));
      assert.equal(r.tier, tierOf(r.count, EVIDENCE.overrides.find((o) => o.chapter === r.slug)));
      assert.ok(registrySlugs.some((c) => c.slug === r.slug), `${r.slug} is not a registry chapter`);
    }
  }
  for (const product of allProducts) {
    const slots = productSlots(product);
    assert.equal(slots.length, product.sections.reduce((n, s) => n + s.count, 0), product.slug);
    assert.deepEqual(new Set(slots.map((s) => s.sectionId)), new Set(product.sections.map((s) => s.id)));
  }
  const overrides = EVIDENCE.overrides.map((o) => o.chapter);
  for (const slug of overrides) assert.ok(computed.some((r) => r.slug === slug), `override ${slug} lost its chapter`);
  assert.equal(computed.filter((r) => r.tier === 'A' || r.tier === 'B').length, 63);
});

test('the tracker lists every product once, in writing order, with a valid status', () => {
  const tracker = rows(read('docs/AAI-ATC-PROGRESS.md'));
  const seen = tracker.map((r) => r.find((c) => c.startsWith('aai-je-atc-'))).filter(Boolean);
  assert.deepEqual(seen, allProducts.map((p) => p.slug));
  assert.equal(new Set(seen).size, seen.length);
  const statuses = tracker.filter((r) => r.some((c) => c.startsWith('aai-je-atc-'))).map((r) => r[r.length - 1]);
  assert.ok(statuses.every((s) => ['-', 'draft', 'live'].includes(s)));
  const totalQ = allProducts.reduce((n, p) => n + p.sections.reduce((m, s) => m + s.count, 0), 0);
  assert.equal(totalQ, 3680);
  assert.match(read('docs/AAI-ATC-PROGRESS.md'), /3,680 questions/);
});

test('every chapter has exactly one card, in the right subject file, with the computed tier', () => {
  const files = { physics: 'Physics', maths: 'Maths', english: 'English', reasoning: 'Reasoning', quant: 'Quant', gk: 'GK' };
  const cards = [];
  for (const [file, subject] of Object.entries(files)) {
    const text = read(`${FOLDER}/subjects/${file}.md`);
    assert.match(text, /## Chapter cards/, `${file} has no card table`);
    const body = text.split('## Chapter cards')[1];
    for (const r of rows(body)) {
      if (!registrySlugs.some((c) => c.slug === r[0])) continue;
      assert.ok(r[1] && r[2] && r[3], `${file}/${r[0]}: empty card`);
      cards.push({ slug: r[0], tier: r[1], subject });
    }
    assert.ok(body.length > 500, `${file} cards look empty`);
  }
  assert.deepEqual(cards.map((c) => c.slug).sort(), registrySlugs.map((c) => c.slug).sort());
  for (const card of cards) {
    const row = computed.find((r) => r.slug === card.slug);
    assert.equal(card.tier, row.tier, `${card.slug}: card tier ${card.tier}, computed ${row.tier}`);
    assert.equal(card.subject, registrySlugs.find((c) => c.slug === card.slug).subject);
  }
});

test('the blueprint weight tables are the computed tables, not a memory of them', () => {
  const blueprint = rows(read('docs/AAI-ATC-BLUEPRINT.md'));
  const listed = blueprint.filter((r) => computed.some((c) => c.slug === r[1]) && /^\d+$/.test(r[2] || ''));
  assert.equal(listed.length, computed.length);
  for (const r of listed) {
    const row = computed.find((c) => c.slug === r[1]);
    assert.deepEqual([Number(r[2]), Number(r[3]), Number(r[4]), r[5]], [row.count, row.perPaper, row.slots, row.tier], r[1]);
  }
  for (const section of SECTIONS) {
    const inSection = listed.filter((r) => computed.find((c) => c.slug === r[1]).section === section.id);
    assert.equal(inSection.reduce((n, r) => n + Number(r[4]), 0), section.count, section.id);
  }
  for (const id of EVIDENCE.gaps.map((_, i) => i)) assert.ok(EVIDENCE.gaps[id].length > 20);
});

test('the PYQ plan and the handoff tell the truth about what is readable', () => {
  const plan = read('docs/AAI-ATC-PYQ-PLAN.md');
  assert.match(plan, /prepp\.in/);
  assert.match(plan, /reprint key/i);
  assert.match(plan, /not opened yet/);
  assert.doesNotMatch(read('content-engine/aatc/exam.md'), /no readable full paper/i);
  assert.doesNotMatch(read(`${FOLDER}/TIPS.md`), /No full AAI ATC paper is readable/i);
  assert.match(plan, /readable/);
  for (const paper of EVIDENCE.papers) assert.ok(plan.includes(paper.provenance), `${paper.provenance} missing from the plan`);
  assert.ok(EVIDENCE.papers.filter((p) => p.readable === 'opened').length >= 5);
  assert.ok(EVIDENCE.papers.every((p) => p.caveats && p.source_url.startsWith('https://')));
  const handoff = read('docs/AAI-ATC-HANDOFF.md');
  for (const cmd of ['atc next', 'atc status', 'atc trends', 'atc publish']) assert.ok(handoff.includes(cmd), cmd);
  assert.match(handoff, /exam_id = 'aai-je-atc'/);
  assert.match(handoff, /is_published = false/);
  const readme = read(`${FOLDER}/README.md`);
  for (const file of ['exam.md', 'types/pyq.md', 'evidence.json', 'lib.mjs', 'check-pyq.mjs', 'aatc-trends.mjs']) {
    assert.ok(readme.includes(file), `${file} missing from README`);
  }
});

test('every SQL file stays inside AAI ATC and never deletes', () => {
  for (const f of ['status', 'insert', 'verify', 'publish', 'audit']) {
    const sql = read(`${FOLDER}/sql/${f}.sql`);
    assert.match(sql, /aai-je-atc/, `${f}.sql is not scoped to the exam`);
    assert.doesNotMatch(sql, /\bicg|afcat|upsc/i, `${f}.sql touches another exam`);
    assert.doesNotMatch(sql, /\bDELETE\b|\bDROP\b|\bTRUNCATE\b/i, `${f}.sql deletes`);
    if (f !== 'status' && f !== 'audit') assert.match(sql, /exam_id = 'aai-je-atc'/, `${f}.sql has no exam filter`);
  }
  assert.match(read(`${FOLDER}/sql/insert.sql`), /<QUESTIONS_JSON>/);
  assert.match(read(`${FOLDER}/sql/insert.sql`), /ON CONFLICT \(slug\) DO NOTHING/);
  assert.match(read(`${FOLDER}/sql/verify.sql`), /digest/);
  assert.match(read(`${FOLDER}/sql/publish.sql`), /slug = '<SLUG>'/);
  assert.match(read(`${FOLDER}/sql/publish.sql`), /is_published = false/);
});

test('the pipeline never writes into the repo: no payloads, no question text, one tracker', () => {
  const next = read('content-engine/aatc-next.mjs');
  assert.deepEqual([...next.matchAll(/writeFileSync\(([^,]+)/g)].map((m) => m[1]), ['root + TRACKER']);
  assert.match(next, /const TRACKER = 'docs\/AAI-ATC-PROGRESS\.md';/);
  const gate = read('content-engine/check-pyq.mjs');
  assert.doesNotMatch(gate, /supabase|fetch\(|https?:\/\//i);
  assert.match(gate, /process\.exit\(problems\.length \? 1 : 0\)/);
  const trends = read('content-engine/aatc-trends.mjs');
  assert.doesNotMatch(trends, /writeFileSync|appendFileSync/);
  const files = fs.readdirSync(new URL(`../${FOLDER}`, import.meta.url), { recursive: true }).map(String).filter((f) => f.includes('.'));
  for (const f of files.filter((x) => x !== 'types/pyq.md')) {
    const text = read(`${FOLDER}/${f}`);
    assert.doesNotMatch(text, /"correct_index"\s*:\s*[0-3]\s*,/, `${f} contains a question object`);
    assert.doesNotMatch(text, /"options"\s*:\s*\{\s*"en"/, `${f} contains options`);
  }
  // types/pyq.md carries the object shape once, as a schema with placeholders only.
  const schema = read(`${FOLDER}/types/pyq.md`);
  assert.equal([...schema.matchAll(/"correct_index"/g)].length, 1);
  assert.match(schema, /"question": \{ "en": "\.\.\.", "hi": "\.\.\." \}/);
  for (const f of ['docs/AAI-ATC-BLUEPRINT.md', 'docs/AAI-ATC-PYQ-PLAN.md', 'docs/AAI-ATC-PROGRESS.md', 'docs/AAI-ATC-HANDOFF.md']) {
    assert.doesNotMatch(read(f), /"correct_index"|"short_trick"\s*:/, `${f} carries a payload`);
  }
});

test('every shift has a readable paper copy and its recreated product points at it', () => {
  const papers = allProducts.filter((p) => p.kind === 'paper' && p.sourced);
  const pattern = allProducts.filter((p) => p.kind === 'paper' && !p.sourced);
  assert.equal(papers.length, EVIDENCE.papers.length);
  assert.equal(pattern.length, 5);
  assert.equal(allProducts[0].sourced, true, 'the first product to write must be a true PYQ paper');
  for (const product of papers) {
    const paper = EVIDENCE.papers.find((p) => p.id === product.paper_id);
    assert.ok(paper, `${product.slug} has no paper`);
    const source = EVIDENCE.sources.find((s) => s.id === product.source_id);
    assert.ok(source, `${product.slug}: source ${product.source_id} missing`);
    assert.equal(source.kind, 'paper-pdf');
    assert.equal(source.id, paper.provenance);
    assert.ok(source.url.startsWith('https://'), `${source.id} has no live link`);
    assert.match(product.pyq_tag, /^PYQ /);
    assert.ok(['opened', 'listed'].includes(product.readable));
    assert.equal(product.sections.reduce((n, s) => n + s.count, 0), 120);
  }
  for (const product of pattern) assert.match(product.pyq_tag, /^Pattern /);
  const figures = allProducts.filter((p) => p.figures);
  assert.equal(figures.length, 1, 'exactly one product ships figures');
  assert.equal(figures[0].slug, 'aai-je-atc-figure-reasoning-20');
  assert.equal(figures[0].sections.reduce((n, s) => n + s.count, 0), 20);
  assert.match(figures[0].label, /figures drawn by us/);
  assert.match(figures[0].pyq_tag, /^Pattern /);
  // the gate must let a recreated paper land short of 120, and refuse anything above it
  const gate = read('content-engine/check-pyq.mjs');
  assert.match(gate, /sourcedPaper \? 95 : expectedTotal/);
  assert.match(gate, /must be this paper's copy/);
  // figures: self-drawn svg only, never on a PYQ item, digest carries the picture
  assert.match(gate, /data:image\\\/svg\\\+xml/);
  assert.match(gate, /a recreated paper may not carry an image/);
  assert.match(gate, /q\.image_url \?\? ''/);
  assert.match(read(`${FOLDER}/sql/verify.sql`), /image on a PYQ item/);
  assert.match(read(`${FOLDER}/sql/verify.sql`), /coalesce\(q->>'image_url', ''\)\)\) AS fp/);
  // dated GK honesty
  assert.match(gate, /time-bound claim without a year/);
});

test('a recreated paper can be gated one section at a time', () => {
  const gate = read('content-engine/check-pyq.mjs');
  assert.match(gate, /--section/);
  assert.match(gate, /const idOffset = sectionOnly/);
  assert.match(gate, /String\(idOffset \+ i \+ 1\)/);
  const tips = read(`${FOLDER}/TIPS.md`);
  assert.match(tips, /--section/);
  assert.match(tips, /insert\.sql`? step 2/);
  // the seed is per section, so a section file's letters must be reproducible from lib.letters
  const paper = allProducts.find((p) => p.slug === 'aai-je-atc-pyq-2025-07-14-s1');
  assert.equal(letters(paper.slug + 'english', 20), 'CDCDACBADADCBDBCBAAB');
  assert.equal(letters(paper.slug + 'reasoning', 15).length, 15);
});

test('answer letters are balanced and never three in a row', () => {
  for (const product of allProducts) {
    for (const s of product.sections) {
      const seq = letters(product.slug + s.id, s.count);
      assert.equal(seq.length, s.count);
      assert.doesNotMatch(seq, /(.)\1\1/, `${product.slug}/${s.id}`);
      const counts = ['A', 'B', 'C', 'D'].map((l) => seq.split('').filter((x) => x === l).length);
      assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `${product.slug}/${s.id}: ${counts}`);
    }
  }
});

// ---- Mock phase (Phase 2): additive. PYQ expectations above stay untouched. ----

test('mock phase covers every registry chapter with 4 sets of 20', () => {
  const all = mockProducts();
  const chapters = new Set(all.map((p) => p.chapter));
  assert.equal(chapters.size, registrySlugs.length, `mock chapters ${chapters.size} != registry ${registrySlugs.length}`);
  assert.equal(all.length, registrySlugs.length * SETS_PER_CHAPTER);
  const totalQ = all.reduce((n, p) => n + p.sections.reduce((m, s) => m + s.count, 0), 0);
  assert.equal(totalQ, registrySlugs.length * SETS_PER_CHAPTER * QUESTIONS_PER_SET);
  assert.equal(new Set(all.map((p) => p.slug)).size, all.length);
  // every mock set is a 20-Q block on one chapter of its own subject
  for (const p of all) {
    assert.equal(p.kind, 'mock');
    assert.equal(p.sourced, false);
    assert.equal(p.content_type, 'block');
    assert.equal(p.category, 'Mock');
    assert.equal(p.sections.length, 1);
    assert.equal(p.sections[0].count, QUESTIONS_PER_SET);
    assert.ok(registrySlugs.some((c) => c.slug === p.chapter && c.subject === p.subject), `${p.slug} chapter/subject off`);
    assert.match(p.pyq_tag, /^Mock — /);
    assert.doesNotMatch(p.pyq_tag, /PYQ/i);
    assert.match(p.label, /^Mock .+ set [1-4] \(not a PYQ\)$/);
    assert.ok(p.set >= 1 && p.set <= SETS_PER_CHAPTER);
  }
});

test('mock tracker lists every mock set once, in writing order, with a valid status', () => {
  const tracker = rows(read('docs/AAI-ATC-MOCK-PROGRESS.md'));
  const seen = tracker.map((r) => r.find((c) => c.startsWith('aai-je-atc-mock-'))).filter(Boolean);
  assert.deepEqual(seen, mockProducts().map((p) => p.slug));
  assert.equal(new Set(seen).size, seen.length);
  const statuses = tracker.filter((r) => r.some((c) => c.startsWith('aai-je-atc-mock-'))).map((r) => r[r.length - 1]);
  assert.ok(statuses.every((s) => ['-', 'draft', 'live'].includes(s)));
  const totalQ = mockProducts().reduce((n, p) => n + p.sections.reduce((m, s) => m + s.count, 0), 0);
  assert.equal(totalQ, 7520);
  assert.match(read('docs/AAI-ATC-MOCK-PROGRESS.md'), /7,520 questions/);
  // the PYQ tracker stays untouched by mocks
  const pyqTracker = rows(read('docs/AAI-ATC-PROGRESS.md'));
  const pyqSlugs = pyqTracker.map((r) => r.find((c) => c.startsWith('aai-je-atc-'))).filter(Boolean);
  assert.ok(pyqSlugs.every((s) => !s.includes('-mock-')));
});

test('mock letters are balanced and never three in a row', () => {
  for (const product of mockProducts()) {
    const seq = mockLetters(product.slug, QUESTIONS_PER_SET);
    assert.equal(seq.length, QUESTIONS_PER_SET);
    assert.doesNotMatch(seq, /(.)\1\1/, product.slug);
    const counts = ['A', 'B', 'C', 'D'].map((l) => seq.split('').filter((x) => x === l).length);
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `${product.slug}: ${counts}`);
  }
});

test('mock batches are two sets of one chapter and progress is trackable', () => {
  const status = new Map(mockProducts().map((p) => [p.slug, '-']));
  const batch = nextMockBatch(status);
  assert.ok(batch, 'a fresh status must yield a batch');
  assert.equal(batch.length, 2);
  assert.equal(batch[0].chapter, batch[1].chapter, 'both sets of a batch must be one chapter');
  assert.equal(batch[1].set, batch[0].set + 1, 'the second set must be the next one of the same chapter');
  // progress sees the chapter move from 0 to 2 of 4 sets done
  batch.forEach((p) => status.set(p.slug, 'draft'));
  const prog = chapterProgress(status);
  const row = prog.find((r) => r.chapter === batch[0].chapter);
  assert.equal(row.done, 2);
  // the chapter still has 2 sets left, so the next batch is its remaining sets
  const next = nextMockBatch(status);
  assert.ok(next);
  assert.equal(next[0].chapter, batch[0].chapter, 'a half-done chapter keeps yielding its own remaining sets');
  assert.equal(next[0].set, batch[0].set + 2);
  // finishing the chapter moves on to the next chapter
  next.forEach((p) => status.set(p.slug, 'draft'));
  const after = nextMockBatch(status);
  assert.ok(after);
  assert.notEqual(after[0].chapter, batch[0].chapter, 'a finished chapter yields the next chapter');
  // a fully drafted registry yields no batch
  const full = new Map(mockProducts().map((p) => [p.slug, 'live']));
  assert.equal(nextMockBatch(full), null);
  assert.ok(chapterProgress(full).every((r) => r.done === SETS_PER_CHAPTER));
});

test('mock driver writes only its own tracker and subject prompts exist', () => {
  const driver = read('content-engine/aatc-mock.mjs');
  assert.deepEqual([...driver.matchAll(/writeFileSync\(([^,]+)/g)].map((m) => m[1]), ['root + TRACKER']);
  assert.match(driver, /const TRACKER = 'docs\/AAI-ATC-MOCK-PROGRESS\.md';/);
  assert.doesNotMatch(driver, /supabase|fetch\(|https?:\/\//i);
  for (const subject of MOCK_SUBJECT_ORDER) {
    const file = subject.toLowerCase();
    assert.ok(fs.existsSync(new URL(`../content-engine/aatc/mock-subjects/${file}.md`, import.meta.url)), file);
  }
  // the gate accepts a mock slug from the mock registry and prints the mock label
  const gate = read('content-engine/check-pyq.mjs');
  assert.match(gate, /import \{ mockProducts \} from '\.\/aatc\/mock-lib\.mjs';/);
  assert.match(gate, /products\(\)\.find\(\(p\) => p\.slug === slug\) \|\| mockProducts\(\)\.find\(\(p\) => p\.slug === slug\)/);
  assert.match(gate, /product\.kind !== 'mock'/);
  assert.match(gate, /Mock /);
});

test('mock trends file is complete for every registry chapter', () => {
  const trends = JSON.parse(read('content-engine/aatc/mock-trends.json'));
  assert.equal(trends.exam, 'aai-je-atc');
  for (const subject of MOCK_SUBJECT_ORDER) {
    const entry = trends.subjects[subject];
    assert.ok(entry, subject);
    for (const slug of registrySlugs.filter((c) => c.subject === subject).map((c) => c.slug)) {
      const c = entry.chapters[slug];
      assert.ok(c, `${subject}/${slug} missing from mock-trends`);
      for (const k of ['count5yr', 'tier', 'y2022', 'y2023', 'y2025', 'total3yr']) assert.ok(c[k] !== undefined, `${slug} ${k}`);
      assert.equal(c.y2022 + c.y2023 + c.y2025, c.total3yr, `${slug} year split != total3yr`);
    }
  }
});
