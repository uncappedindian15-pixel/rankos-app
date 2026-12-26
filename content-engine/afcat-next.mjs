// AFCAT only. Writes one file: docs/AFCAT-PROGRESS.md. Never touches ICG files.
// node content-engine/afcat-next.mjs            -> the next 2 sets with their full prompt
// node content-engine/afcat-next.mjs 1          -> only the next set
// node content-engine/afcat-next.mjs --status   -> current 2-set phase and deferred Sets 3-4 counts
// node content-engine/afcat-next.mjs --mark <slug> <1|2|3|4|notes|cards> <-|draft|live>
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => fs.readFileSync(root + p, 'utf8');
const TRACKER = 'docs/AFCAT-PROGRESS.md';
const SUBJECT_FILES = {
  'General Awareness': 'general-awareness',
  'Verbal Ability in English': 'english',
  'Numerical Ability & Reasoning': 'numerical-reasoning',
  'Military Aptitude Test': 'military-aptitude',
};
const FIELDS = ['1', '2', '3', '4', 'notes', 'cards'];
// Current owner phase: generate Set 1-2 only. Sets 3-4 are deferred, not deleted.
const PASSES = [['A', 1, 2], ['B', 1, 2], ['C', 1, 2], ['S', 1, 2]];
const DEFERRED_PASSES = [['A', 3, 4], ['B', 3, 4], ['C', 3, 4], ['S', 3, 4]];
const LEVELS = ['', 'Foundation', 'Exam Level', 'Speed & Application', 'Trap & Concept Check'];
const rows = (text) => text.split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

const progress = read(TRACKER);
let subject = '';
const chapters = new Map();
for (const line of progress.split('\n')) {
  if (line.startsWith('## ')) subject = line.slice(3).trim();
  const [n, name, slug, ...status] = rows(line)[0] || [];
  if (/^\d+$/.test(n)) chapters.set(slug, { n, name, slug, subject, status });
}
// Blueprint row order is the writing order.
const plan = rows(read('docs/AFCAT-BLUEPRINT.md')).filter((r) => /^\d+$/.test(r[0]) && chapters.has(r[2]))
  .map(([order, , slug, tier, score, , , , pattern]) => ({ order: Number(order), tier, score, pattern, ...chapters.get(slug) }));
if (chapters.size !== 58 || new Set(plan.map((p) => p.slug)).size !== 58) throw new Error('AFCAT-PROGRESS.md or AFCAT-BLUEPRINT.md table changed shape');

const args = process.argv.slice(2);
if (args[0] === '--mark') {
  const [, slug, field, status] = args;
  const c = chapters.get(slug);
  if (!c || !FIELDS.includes(field) || !['-', 'draft', 'live'].includes(status)) throw new Error('usage: --mark <slug> <1|2|3|4|notes|cards> <-|draft|live>');
  c.status[FIELDS.indexOf(field)] = status;
  fs.writeFileSync(root + TRACKER, progress.split('\n').map((line) =>
    line.startsWith(`| ${c.n} | `) ? `| ${[c.n, c.name, c.slug, ...c.status].join(' | ')} |` : line).join('\n'));
  console.log(`afcat ${slug} ${field} -> ${status}`);
  process.exit(0);
}

const makeSets = (passes) => passes.flatMap(([tier, ...nums]) => plan.filter((c) => c.tier === tier)
  .flatMap((c) => nums.map((set) => ({ ...c, set, state: c.status[set - 1] }))));
const sets = makeSets(PASSES);
const deferredSets = makeSets(DEFERRED_PASSES);
const pending = sets.filter((s) => s.state === '-');
if (args[0] === '--status') {
  const line = (label, all) => {
    const of = (state) => all.filter((s) => s.state === state).length;
    console.log(`${label}: live ${of('live')}, draft ${of('draft')}, remaining ${of('-')} of ${all.length} sets`);
  };
  for (const [tier, ...nums] of PASSES) line(`current tier ${tier}, Set ${nums.join('-')}`, sets.filter((s) => s.tier === tier && nums.includes(s.set)));
  line('current phase total', sets);
  line('deferred Sets 3-4 (not current work)', deferredSets);
  console.log(pending.length ? `next current-phase: afcat-${pending[0].slug}-set-${pending[0].set}` : 'current 2-set phase complete; Sets 3-4 deferred');
  process.exit(0);
}
if (args[0] && !['1', '2'].includes(args[0])) throw new Error('usage: next.mjs [1|2] | --status | --mark ...');

// 5 of each letter in a fixed, mixed order per set; never 3 of the same letter in a row.
function letters(seedText) {
  let seed = [...seedText].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
  const a = [...'AAAAABBBBBCCCCCDDDDD'];
  do {
    for (let i = a.length - 1; i > 0; i -= 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((seed / 2 ** 32) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  } while (/(.)\1\1/.test(a.join('')));
  return a.join('');
}

const batch = pending.slice(0, Number(args[0] || 2));
if (!batch.length) { console.log('Current 2-set phase is complete. Sets 3-4 are deferred; no new chapter sets will be generated until the owner re-enables them.'); process.exit(0); }

const shown = new Set();
const print = (path, text = read(path)) => { if (!shown.has(path)) { shown.add(path); console.log(text); } };
print('content-engine/core.md');
print('content-engine/afcat/exam.md');
print('content-engine/afcat/types.md');
for (const t of batch) {
  const path = `content-engine/afcat/subjects/${SUBJECT_FILES[t.subject]}.md`;
  const text = read(path);
  print(path, text.split('## Chapter cards')[0]);
  const card = rows(text).find((r) => r[0] === t.slug);
  if (!card) throw new Error(`no chapter card for ${t.slug}`);
  console.log(`## TASK: ${t.name}, Set ${t.set}
slug: afcat-${t.slug}-set-${t.set}
title: ${t.name} — Set ${t.set}
subject: ${t.subject}
chapter: ${t.name}
block_number: ${t.set}
level in the app: ${LEVELS[t.set]}
question ids: afcat-${t.slug}-s${t.set}-q01..q20
card: ${card[t.set]}
evidence: tier ${t.tier}, about ${t.score} questions a paper. ${t.pattern}
answer letters Q1..Q20: ${letters(`afcat${t.slug}${t.set}`)}
`);
}
console.log('Payload and filled SQL stay in /tmp/afcat, never in the repo. After each set: sql/insert.sql, sql/verify.sql, then --mark.');
