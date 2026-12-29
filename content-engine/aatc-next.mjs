// AAI JE (ATC) only. Writes one file: docs/AAI-ATC-PROGRESS.md. Never touches ICG or AFCAT files.
// node content-engine/aatc-next.mjs                 -> the next unwritten product, with its full prompt
// node content-engine/aatc-next.mjs <slug>          -> one product by slug
// node content-engine/aatc-next.mjs --status        -> counts per phase and the next slug
// node content-engine/aatc-next.mjs --mark <slug> <-|draft|live>
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { products, productSlots, letters, sectionById, SECTIONS, chapterRows, paperCount } from './aatc/lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => fs.readFileSync(root + p, 'utf8');
const TRACKER = 'docs/AAI-ATC-PROGRESS.md';
const SUBJECT_FILES = {
  Physics: 'physics', Maths: 'maths', English: 'english', Reasoning: 'reasoning', Quant: 'quant', GK: 'gk',
};
const STATES = ['-', 'draft', 'live'];
const all = products();
const bye = (msg) => { process.stderr.write(`${msg}\n`); process.exit(1); };

const trackerText = read(TRACKER);
const status = new Map();
for (const line of trackerText.split('\n')) {
  if (!line.startsWith('|')) continue;
  const cells = line.split('|').slice(1, -1).map((c) => c.trim());
  const slug = cells.find((c) => c.startsWith('aai-je-atc-'));
  if (!slug) continue;
  const state = cells[cells.length - 1];
  if (!STATES.includes(state)) throw new Error(`${TRACKER}: ${slug} has status "${state}"`);
  status.set(slug, state);
}
const missing = all.filter((p) => !status.has(p.slug));
if (missing.length) bye(`tracker is missing ${missing.length} product(s), first: ${missing[0].slug}. Run: node content-engine/aatc-trends.mjs`);
const unknown = [...status.keys()].filter((s) => !all.some((p) => p.slug === s));
if (unknown.length) bye(`tracker has product(s) the evidence does not produce: ${unknown.join(', ')}`);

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
  console.log(`aatc ${slug} -> ${state}`);
  process.exit(0);
}

if (args[0] === '--status') {
  const groups = [
    ['recreated papers (sourced)', all.filter((p) => p.kind === 'paper' && p.sourced)],
    ['pattern papers', all.filter((p) => p.kind === 'paper' && !p.sourced)],
    ['section sets', all.filter((p) => p.kind === 'sectional')],
    ['chapter banks (tier A+B)', all.filter((p) => p.kind === 'bank')],
  ];
  for (const [label, list] of groups) {
    const count = (s) => list.filter((p) => status.get(p.slug) === s).length;
    const qs = (s) => list.filter((p) => status.get(p.slug) === s).reduce((n, p) => n + p.sections.reduce((m, x) => m + x.count, 0), 0);
    console.log(`${label}: live ${count('live')}, draft ${count('draft')}, remaining ${count('-')} of ${list.length}` +
      ` | questions: ${qs('live')} live, ${qs('draft')} draft, ${qs('-')} to write`);
  }
  const pending = all.filter((p) => status.get(p.slug) === '-');
  console.log(pending.length ? `next: ${pending[0].slug}` : 'every planned product exists. Nothing else is invented without the owner.');
  console.log('Database is the truth: run content-engine/aatc/sql/status.sql and compare before writing.');
  process.exit(0);
}

const wanted = args[0];
let product;
if (wanted) {
  if (wanted.startsWith('--')) bye('usage: aatc-next.mjs [slug] | --status | --mark <slug> <-|draft|live>');
  product = all.find((p) => p.slug === wanted);
  if (!product) bye(`unknown product ${wanted}\nRun: node content-engine/aatc-next.mjs --status`);
} else {
  product = all.find((p) => status.get(p.slug) === '-');
  if (!product) {
    console.log('Every planned product is written. Ask the owner before inventing more.');
    process.exit(0);
  }
}

const shown = new Set();
const print = (path, text = read(path)) => {
  if (shown.has(path)) return;
  shown.add(path);
  console.log(text);
};

print('content-engine/core.md');
print('content-engine/aatc/exam.md');
print('content-engine/aatc/types/pyq.md');

const sections = product.sections;
const subjectOrder = SECTIONS.map((s) => s.id);
sections.sort((a, b) => subjectOrder.indexOf(a.id) - subjectOrder.indexOf(b.id));
for (const s of sections) {
  const path = `content-engine/aatc/subjects/${SUBJECT_FILES[sectionById(s.id).app]}.md`;
  const text = read(path);
  print(path, text.split('## Chapter cards')[0]);
}

const total = sections.reduce((n, s) => n + s.count, 0);
const slotLines = productSlots(product);
const upstream = product.sections.map((s) => {
  const count = slotLines.filter((x) => x.sectionId === s.id).length;
  return `  - ${sectionById(s.id).app}: ${count} Q, answer letters Q1..Q${count} = ${letters(product.slug + s.id, count)}`;
}).join('\n');
const slotList = slotLines.map((x) => `  ${String(x.slotNo).padStart(3, ' ')}. ${x.app.padEnd(9)} ${x.chapter} (tier ${x.tier}, ${x.count} in ${paperCount} shifts)`).join('\n');
const chapterNotes = [...new Set(slotLines.map((x) => x.sectionId))].map((id) => {
  const rows = chapterRows(id).filter((r) => r.slots > 0);
  return `  ${sectionById(id).app}: ` + rows.map((r) => `${r.slug} ${r.slots}`).join(' | ');
}).join('\n');

console.log(`## TASK: ${product.title}

slug: ${product.slug}
title: ${product.title}
exam_id: aai-je-atc
category: PYQ
content_type: ${product.content_type}
questions: ${total}
duration_mins: ${product.minutes}
positive_marks: 1
negative_marks: 0
is_free: ${product.free}
is_published: false
label shown to students: ${product.label}
question ids: ${product.slug}-q001 .. q${String(total).padStart(3, '0')}
${product.chapter ? `chapter: ${product.chapter}\n` : ''}sections:
${upstream}

${product.sourced && product.source_id ? `this paper's source
source id: ${product.source_id}
PDF: ${product.source_url}
read state: ${product.readable}
what the copy gives and does not give: ${product.caveats}

The real paper sets the chapter mix, so there is no slot map below: work down the PDF, item by item, and keep the paper's own order and section sizes (20/15/15/10/30/30). Drop a figure-only item (the copy shows an image placeholder) or a stem cut off mid-sentence; never build a substitute and never tag it PYQ. Aim for 110+ surviving items, floor 95. Solve every item blind; the tick marks printed in these copies are a reprint key and have been wrong, so never copy them.

per-section quality note (what the 13-shift evidence says these sections reward):
${chapterNotes}` : `slot map (exam order; these are the chapters the 13-shift evidence puts in these positions):
${slotList}

per-chapter slot count:
${chapterNotes}`}

Before writing this product read, in this order:
1. content-engine/core.md (quality, solutions, language), then content-engine/aatc/exam.md (paper facts).
2. content-engine/aatc/types/pyq.md (the PYQ rules and the honest labels).
3. The subject prompt of every section above; the chapter card inside it says what AAI asks and the usual trap.
4. Evidence: node content-engine/aatc-trends.mjs${sections.length === 1 ? ` ${sections[0].id}` : ''}

Hard rules for this product:
- ${product.sourced
    ? `SOURCED ONLY. A question may carry a PYQ tag only if you are reading the paper text. Every item: pyq_tag = "${product.pyq_tag}", source = "${product.source_id}". A figure-only or broken item is dropped and listed; it is never invented. Never fill a PYQ paper from memory.`
    : `PATTERN ONLY. No item may be called a PYQ. Every pyq_tag is "${product.pyq_tag}".`}
- ${total === 120
    ? '120 Q, 120 min, +1 / 0. Nobody should need a negative-marking warning: a blank is a certain zero.'
    : `${total} Q, ${product.minutes} min, +1 / 0. Part A and Part B skills must be tested exactly as the section list says.`}
- English section: question.hi = question.en, options.hi = options.en. Every other section: real Hindi stem and options, numbers identical to English.
- Three solution blocks in both languages: short_trick (ends with the answer letter), detailed, exam_trap.
- Difficulty: 40-50% Easy, 35-50% Moderate, at most 20% Hard. No three items of one sub-type in a row; no answer letter three times in a row.
- GK: static and record facts first. A dated fact carries its year in the stem. A fact that has changed since the paper's date is dropped from a recreated paper, never silently updated; in a bank or pattern paper use the current fact with its year. "Current", "latest", "recent" with no year is a gate warning and a stale item by default.
${product.figures ? `- FIGURES ARE OURS. Each item carries one picture in image_url: data:image/svg+xml with a viewBox, under 20000 chars, no <script>, no event handler, no external href. Draw it from a rule (mirror axis, fold line, series step, dice net), render it and look at it before writing the item. Options stay text. A figure that cannot be drawn from a rule is not written.
` : ''}
- Keep the payload outside the repo. /tmp/aatc/<slug>.json (JSON). This repo is public.
- Gate before any SQL: node content-engine/check-pyq.mjs /tmp/aatc/<slug>.json ${product.slug}
  PROBLEMS must be empty and the printed md5 goes into the handover notes.
- Then content-engine/aatc/sql/insert.sql, content-engine/aatc/sql/verify.sql, then:
  node content-engine/aatc-next.mjs --mark ${product.slug} draft
`);
