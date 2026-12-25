#!/usr/bin/env node
// AFCAT set checker. Read only: never writes, never uploads, never prints question text.
// node content-engine/afcat/check-set.mjs <payload.json> [--set <1-4>] [--letters <20 letters A-D>]
// Exit 0 = no errors (warnings may remain). Exit 1 = at least one error.
// Checks the rules from content-engine/core.md and afcat/exam.md that a script can check.
// Not checked by code (still manual, see afcat/PIPELINE.md): blind solve, numerical recomputation,
// facts, Hindi quality, and whether short_trick really works.
import fs from 'node:fs';

const LIMITS = { short_trick: 180, detailed: 450, exam_trap: 220 };
const BLOCKS = ['short_trick', 'detailed', 'exam_trap'];
const DIFF_TARGET = { Easy: 7, Moderate: 10, Hard: 3 };
const LETTERS = 'ABCD';
const DEVANAGARI = /[\u0900-\u097F]/;

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const file = args[0];
const setNo = flag('--set');
const wantLetters = flag('--letters');
if (!file || (setNo && !/^[1-4]$/.test(setNo)) || (wantLetters && !/^[A-D]{20}$/.test(wantLetters))) {
  console.error('usage: check-set.mjs <payload.json> [--set 1-4] [--letters ABCD...20]');
  process.exit(2);
}

const errors = [];
const warnings = [];
const err = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);
const norm = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const words = (s) => new Set(norm(s).split(' ').filter(Boolean));
const jaccard = (a, b) => {
  const inter = [...a].filter((w) => b.has(w)).length;
  return inter / (a.size + b.size - inter || 1);
};

let items;
try {
  items = JSON.parse(fs.readFileSync(file, 'utf8'));
} catch (e) {
  console.log('FAIL: file is not valid JSON');
  process.exit(1);
}
if (!Array.isArray(items)) { console.log('FAIL: top level must be an array of 20 items'); process.exit(1); }
if (items.length !== 20) err(`need exactly 20 items, found ${items.length}`);

const slugs = new Set();
const stems = [];
const diffCount = {};
const letterStr = [];
const bannedNone = [];
const bannedNot = [];
const solLen = [];

items.forEach((q, i) => {
  const n = String(i + 1).padStart(2, '0');
  const tag = `Q${n}`;

  const m = /^afcat-(.+)-s(\d)-q(\d{2})$/.exec(q.id || '');
  if (!m) err(`${tag}: id must look like afcat-<chapter>-s<set>-q<nn>`);
  else {
    slugs.add(m[1]);
    if (Number(m[3]) !== i + 1) err(`${tag}: id number ${m[3]} does not match position`);
    if (setNo && m[2] !== setNo) err(`${tag}: id says set ${m[2]}, expected set ${setNo}`);
  }

  if (q.pyq_tag !== 'Practice') warn(`${tag}: pyq_tag is "${q.pyq_tag}", our own questions use "Practice"`);
  if (typeof q.subject !== 'string' || !q.subject) err(`${tag}: subject missing`);
  if (!(q.difficulty in DIFF_TARGET)) err(`${tag}: difficulty must be Easy, Moderate or Hard`);
  diffCount[q.difficulty] = (diffCount[q.difficulty] || 0) + 1;

  // English-only paper: the Hindi fields must be exact copies of the English (exam.md, core.md section 5).
  const qen = q.question?.en;
  if (typeof qen !== 'string' || !qen.trim()) err(`${tag}: question.en missing`);
  if (q.question?.hi !== qen) err(`${tag}: AFCAT is English only, so question.hi must equal question.en`);
  stems.push({ tag, text: qen || '' });

  const opts = q.options?.en;
  if (!Array.isArray(opts) || opts.length !== 4) err(`${tag}: options.en must have exactly 4 entries`);
  else {
    if (JSON.stringify(q.options?.hi) !== JSON.stringify(opts)) err(`${tag}: options.hi must equal options.en`);
    const seen = new Set();
    for (const o of opts) {
      const k = norm(o);
      if (!k) err(`${tag}: empty option`);
      if (seen.has(k)) err(`${tag}: two options are the same`);
      seen.add(k);
    }
    if (/all of the above/i.test(opts.join(' '))) err(`${tag}: "All of the above" is banned`);
    if (/none of (these|the above)/i.test(opts.join(' '))) bannedNone.push(tag);
    if (/\b(NOT|EXCEPT)\b/.test(qen)) bannedNot.push(tag);

    // The right option should not stand out by length (core.md section 3).
    const sorted = opts.map((o, j) => ({ j, len: String(o).length })).sort((a, b) => b.len - a.len);
    if (Number.isInteger(q.correct_index) && sorted[0].j === q.correct_index && sorted[0].len > 1.4 * sorted[1].len) {
      warn(`${tag}: the correct option is much longer than the others, check it does not give itself away`);
    }
  }

  if (!Number.isInteger(q.correct_index) || q.correct_index < 0 || q.correct_index > 3) {
    err(`${tag}: correct_index must be 0-3`);
  }
  letterStr.push(LETTERS[q.correct_index] ?? '?');

  const sol = q.solution || {};
  let total = 0;
  for (const b of BLOCKS) {
    const block = sol[b];
    if (!block || typeof block.en !== 'string' || typeof block.hi !== 'string') {
      err(`${tag}: solution.${b} needs en and hi`);
      continue;
    }
    if (block.en.length > LIMITS[b]) err(`${tag}: solution.${b}.en is ${block.en.length} chars, max ${LIMITS[b]}`);
    if (!DEVANAGARI.test(block.hi)) err(`${tag}: solution.${b}.hi has no Devanagari text`);
    if (block.hi === block.en) err(`${tag}: solution.${b}.hi is the English text, write it in Hindi`);
    total += block.en.length;
    if (/\$/.test(block.en + qen)) warn(`${tag}: "$" found; use it only for maths`);
  }
  solLen.push(total);
});

// Set-level rules
if (slugs.size > 1) err(`items come from ${slugs.size} different chapters: ${[...slugs].join(', ')}`);
for (const [level, want] of Object.entries(DIFF_TARGET)) {
  if ((diffCount[level] || 0) !== want) err(`difficulty ${level}: ${diffCount[level] || 0}, need ${want} (7 Easy, 10 Moderate, 3 Hard)`);
}
const counts = {};
for (const c of letterStr) counts[c] = (counts[c] || 0) + 1;
for (const c of LETTERS) {
  if ((counts[c] || 0) !== 5) err(`answer letter ${c}: ${counts[c] || 0}, need 5`);
}
const run = /(.)\1\1/.exec(letterStr.join(''));
if (run) err(`three correct answers in a row (${run[0]}) starting at question ${run.index + 1}`);
if (wantLetters && wantLetters !== letterStr.join('')) {
  err(`answer letters differ from the planned string (got ${letterStr.join('')})`);
}
if (bannedNone.length > 1) err(`"None of these" in ${bannedNone.length} items (max 1 per set): ${bannedNone.join(', ')}`);
if (bannedNot.length > 2) err(`NOT/EXCEPT in ${bannedNot.length} stems (max 2 per set)`);

// Duplicate and near-duplicate stems inside the set
const sets = stems.map((s) => ({ ...s, w: words(s.text) }));
for (let a = 0; a < sets.length; a += 1) {
  for (let b = a + 1; b < sets.length; b += 1) {
    if (!sets[a].text || !sets[b].text) continue;
    if (norm(sets[a].text) === norm(sets[b].text)) err(`${sets[a].tag} and ${sets[b].tag} have the same stem`);
    else if (jaccard(sets[a].w, sets[b].w) > 0.8) warn(`${sets[a].tag} and ${sets[b].tag} look almost the same, check for a repeat`);
  }
}

// Last 5 against first 5 (core.md section 7): solutions must not get shorter or thinner.
if (items.length === 20) {
  const first = solLen.slice(0, 5).reduce((x, y) => x + y, 0) / 5;
  const last = solLen.slice(15).reduce((x, y) => x + y, 0) / 5;
  if (last < 0.8 * first) warn(`Q16-Q20 solutions average ${Math.round(last)} chars, Q1-Q5 average ${Math.round(first)}: compare them by hand`);
}

const summary = `set: ${[...slugs].join(',') || '?'}${setNo ? ` (set ${setNo})` : ''} · items ${items.length} · ` +
  `levels Easy ${diffCount.Easy || 0} / Moderate ${diffCount.Moderate || 0} / Hard ${diffCount.Hard || 0} · ` +
  `letters ${letterStr.join('')}`;
console.log(summary);
for (const e of errors) console.log(`ERROR  ${e}`);
for (const w of warnings) console.log(`WARN   ${w}`);
console.log(errors.length ? `FAIL: ${errors.length} error(s), ${warnings.length} warning(s)` : `PASS: ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
