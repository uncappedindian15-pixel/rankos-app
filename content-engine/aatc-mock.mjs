// AAI JE (ATC) chapter-mock driver. AAI ATC only. Writes one file: docs/AAI-ATC-MOCK-PROGRESS.md.
// Never touches ICG or AFCAT files, and never the PYQ-phase tracker.
// node content-engine/aatc-mock.mjs                 -> the next batch (2 sets = 40 Q), with its full prompt
// node content-engine/aatc-mock.mjs <slug>          -> one mock set by slug
// node content-engine/aatc-mock.mjs --status        -> progress per chapter and the next batch
// node content-engine/aatc-mock.mjs --mark <slug> <-|draft|live>
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mockProducts, nextMockBatch, mockLetters, chapterProgress, SETS_PER_CHAPTER, QUESTIONS_PER_SET, MOCK_SUBJECT_ORDER } from './aatc/mock-lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => fs.readFileSync(root + p, 'utf8');
const TRACKER = 'docs/AAI-ATC-MOCK-PROGRESS.md';
const SUBJECT_FILES = {
  Physics: 'physics', Maths: 'maths', English: 'english', Reasoning: 'reasoning', Quant: 'quant', GK: 'gk',
};
const STATES = ['-', 'draft', 'live'];
const all = mockProducts();
const bye = (msg) => { process.stderr.write(`${msg}\n`); process.exit(1); };

const trackerText = read(TRACKER);
const status = new Map();
for (const line of trackerText.split('\n')) {
  if (!line.startsWith('|')) continue;
  const cells = line.split('|').slice(1, -1).map((c) => c.trim());
  const slug = cells.find((c) => c.startsWith('aai-je-atc-mock-'));
  if (!slug) continue;
  const state = cells[cells.length - 1];
  if (!STATES.includes(state)) throw new Error(`${TRACKER}: ${slug} has status "${state}"`);
  status.set(slug, state);
}
const missing = all.filter((p) => !status.has(p.slug));
if (missing.length) bye(`tracker is missing ${missing.length} mock set(s), first: ${missing[0].slug}. Rebuild docs/AAI-ATC-MOCK-PROGRESS.md from mock-lib.mjs.`);
const unknown = [...status.keys()].filter((s) => !all.some((p) => p.slug === s));
if (unknown.length) bye(`tracker has mock set(s) the registry does not produce: ${unknown.join(', ')}`);

const args = process.argv.slice(2);

if (args[0] === '--mark') {
  const [, slug, state] = args;
  if (!status.has(slug)) bye(`unknown slug ${slug}`);
  if (!STATES.includes(state)) bye('usage: --mark <slug> <-|draft|live>');
  const next = trackerText.split('\n').map((line) => {
    if (!line.startsWith('|')) return line;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (!cells.includes(slug)) return line;
    cells[cells.length - 1] = state;
    return `| ${cells.join(' | ')} |`;
  }).join('\n');
  fs.writeFileSync(root + TRACKER, next);
  console.log(`aatc-mock ${slug} -> ${state}`);
  process.exit(0);
}

if (args[0] === '--status') {
  const progress = chapterProgress(status);
  for (const subject of MOCK_SUBJECT_ORDER) {
    const rows = progress.filter((r) => r.subject === subject);
    const done = rows.filter((r) => r.done === SETS_PER_CHAPTER).length;
    const qs = rows.reduce((n, r) => n + r.done * QUESTIONS_PER_SET, 0);
    console.log(`${subject}: ${done}/${rows.length} chapters complete | ${qs} of ${rows.length * SETS_PER_CHAPTER * QUESTIONS_PER_SET} questions written`);
  }
  const total = progress.reduce((n, r) => n + r.done * QUESTIONS_PER_SET, 0);
  const target = all.length * QUESTIONS_PER_SET;
  console.log(`total: ${total}/${target} questions (${all.filter((p) => status.get(p.slug) !== '-').length}/${all.length} sets)`);
  const batch = nextMockBatch(status);
  console.log(batch ? `next batch: ${batch.map((p) => p.slug).join(' + ')}` : 'every chapter of every subject has all 80 questions. Nothing else is invented without the owner.');
  console.log('Database is the truth: run content-engine/aatc/sql/status.sql and compare before writing.');
  process.exit(0);
}

const wanted = args[0];
let product;
if (wanted) {
  if (wanted.startsWith('--')) bye('usage: aatc-mock.mjs [slug] | --status | --mark <slug> <-|draft|live>');
  product = all.find((p) => p.slug === wanted);
  if (!product) bye(`unknown mock set ${wanted}\nRun: node content-engine/aatc-mock.mjs --status`);
} else {
  const batch = nextMockBatch(status);
  if (!batch) {
    console.log('Every chapter of every subject has all 80 questions. Ask the owner before inventing more.');
    process.exit(0);
  }
  // A batch is two sets of the same chapter: print both prompts, one after the other.
  for (const p of batch) {
    printTask(p);
    console.log('');
  }
  process.exit(0);
}
printTask(product);

function printTask(p) {
  console.log(read('content-engine/core.md'));
  console.log(read('content-engine/aatc/exam.md'));
  console.log(read('content-engine/aatc/types/mock.md'));
  console.log(read(`content-engine/aatc/mock-subjects/${SUBJECT_FILES[p.subject]}.md`));
  const letterStr = mockLetters(p.slug, p.sections[0].count);
  console.log(`## TASK: ${p.title}

slug: ${p.slug}
title: ${p.title}
exam_id: aai-je-atc
category: Mock
content_type: ${p.content_type}
questions: ${p.sections[0].count}
duration_mins: ${p.minutes}
positive_marks: 1
negative_marks: 0
is_free: false
is_published: false
label shown to students: ${p.label}
question ids: ${p.slug}-q001 .. q${String(p.sections[0].count).padStart(3, '0')}
chapter: ${p.chapter}
subject: ${p.subject}
tier: ${p.tier} (3-year PYQ count ${p.trend.total3yr}: ${p.trend.y2022} in 2022, ${p.trend.y2023} in 2023, ${p.trend.y2025} in 2025)
concept focus: ${p.concept}
answer letters (exact string): ${letterStr}

This is ONE set of 20 questions on ONE chapter. It is a batch of two sets:
write this set and the next set of the same chapter (${p.chapter}, set ${p.set + 1}) together, carefully,
before moving to any other chapter.

Hard rules for this set:
- MOCK ONLY. No item may be called a PYQ. Every pyq_tag is exactly "${p.pyq_tag}", source = null.
  Read every ATC question already stored in the database first; repeat nothing, clone no PYQ stem.
- ${p.sections[0].count} Q, ${p.minutes} min, +1 / 0. No negative marking: teach "attempt all" in the trap block where it fits.
- Every item is on chapter "${p.chapter}" only. All concepts of the chapter must appear across the 80 questions of the chapter (see the concept checklist in the subject prompt); this set takes its share.
- English section: question.hi = question.en, options.hi = options.en. Every other section: real Hindi stem and options, numbers identical to English.
- Three solution blocks in both languages: short_trick (ends with the answer letter), detailed, exam_trap.
- Difficulty: 40-50% Easy, 35-50% Moderate, at most 20% Hard. No three items of one sub-type in a row; no answer letter three times in a row.
- Answer letters must be exactly: ${letterStr}.
- Keep the payload outside the repo. /tmp/aatc/<slug>.json (JSON). This repo is public.
- Gate before any SQL: node content-engine/check-pyq.mjs /tmp/aatc/<slug>.json ${p.slug}
  PROBLEMS must be empty and the printed md5 goes into the handover notes.
- Then content-engine/aatc/sql/insert.sql (category 'Mock'), content-engine/aatc/sql/verify.sql, then:
  node content-engine/aatc-mock.mjs --mark ${p.slug} draft`);
}
