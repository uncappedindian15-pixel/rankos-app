// node content-engine/next.mjs            -> the next 2 sets with their full prompt
// node content-engine/next.mjs 1          -> only the next set
// node content-engine/next.mjs --status   -> counts
// node content-engine/next.mjs --mark <slug> <1|2> <-|draft|live>
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => fs.readFileSync(root + p, 'utf8');
const EXAM = 'icg-cgcat';
const SUBJECT_FILES = {
  English: 'english',
  'Reasoning & Numerical Ability': 'reasoning-numerical',
  'General Science & Mathematical Aptitude': 'science-maths',
  'General Knowledge': 'general-knowledge',
};
const rows = (text) => text.split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

const progress = read('docs/PROGRESS.md');
let subject = '';
const chapters = [];
for (const line of progress.split('\n')) {
  if (line.startsWith('## ')) subject = line.slice(3).trim();
  const [n, name, slug, s1, s2] = rows(line)[0] || [];
  if (/^\d+$/.test(n)) chapters.push({ n: Number(n), name, slug, subject, status: [s1, s2] });
}
const blueprint = new Map(rows(read('docs/ICG-BLUEPRINT.md')).filter((r) => /^\d+$/.test(r[0]))
  .map(([n, , count, tier, types]) => [Number(n), { count: Number(count), tier, types }]));
if (chapters.length !== 60 || blueprint.size !== 60) throw new Error('PROGRESS.md or ICG-BLUEPRINT.md table changed shape');

const args = process.argv.slice(2);
if (args[0] === '--mark') {
  const [, slug, set, status] = args;
  const c = chapters.find((x) => x.slug === slug);
  if (!c || !['1', '2'].includes(set) || !['-', 'draft', 'live'].includes(status)) throw new Error('usage: --mark <slug> <1|2> <-|draft|live>');
  c.status[set - 1] = status;
  fs.writeFileSync(root + 'docs/PROGRESS.md', progress.split('\n').map((line) =>
    line.startsWith(`| ${c.n} | `) ? `| ${c.n} | ${c.name} | ${c.slug} | ${c.status[0]} | ${c.status[1]} |` : line).join('\n'));
  console.log(`${slug} set ${set} -> ${status}`);
  process.exit(0);
}

// Chapters with the most model-paper questions come first.
const ordered = [...chapters].sort((a, b) => blueprint.get(b.n).count - blueprint.get(a.n).count || a.n - b.n);
const pending = ordered.flatMap((c) => [1, 2].filter((s) => c.status[s - 1] === '-').map((set) => ({ ...c, set })));
if (args[0] === '--status') {
  console.log(`done ${120 - pending.length}/120 sets, pending ${pending.length}`);
  process.exit(0);
}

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

const count = Math.min(Number(args[0]) || 2, 2);
const batch = pending.slice(0, count);
if (!batch.length) { console.log('All chapter sets are done. Next: full mocks (content-engine/types/full-mock.md).'); process.exit(0); }

const shown = new Set();
const print = (path) => { if (!shown.has(path)) { shown.add(path); console.log(read(path)); } };
print('content-engine/core.md');
print(`content-engine/exams/${EXAM}.md`);
print('content-engine/types/chapter-set.md');
for (const t of batch) {
  const path = `content-engine/subjects/${SUBJECT_FILES[t.subject]}.md`;
  const text = read(path);
  if (!shown.has(path)) { shown.add(path); console.log(text.split('## Chapter cards')[0]); }
  const card = rows(text).find((r) => r[0] === t.slug);
  if (!card) throw new Error(`no chapter card for ${t.slug}`);
  const bp = blueprint.get(t.n);
  console.log(`## TASK: ${t.name}, Set ${t.set}
slug: ${EXAM}-${t.slug}-set-${t.set}
title: ${t.name} — Set ${t.set}
subject: ${t.subject}
chapter: ${t.name}
question ids: ${t.slug}-s${t.set}-q01..q20
card: ${card[t.set]}
model paper: tier ${bp.tier}, ${bp.count} question(s): ${bp.types}
answer letters Q1..Q20: ${letters(t.slug + t.set)}
`);
}
console.log('After each set: content-engine/sql/insert.sql, then content-engine/sql/verify.sql, then --mark.');
