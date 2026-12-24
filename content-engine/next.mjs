// node content-engine/next.mjs            -> the next 2 sets with their full prompt
// node content-engine/next.mjs 1          -> only the next set
// node content-engine/next.mjs --status   -> counts
// node content-engine/next.mjs --mark <slug> <1|2> <-|draft|live>
// node content-engine/next.mjs mock [n]  -> full prompt and 100 slots of the next (or given) full mock
// node content-engine/next.mjs --mark-mock <n> <-|building|draft|live>
// node content-engine/next.mjs notes [count | slug]  -> full prompt of the next short notes (default 1) or of one chapter
// node content-engine/next.mjs --mark-notes <slug> <-|draft|live> [answered/total]
// node content-engine/next.mjs cards [count 1-12 | slug]  -> full prompt of the next flashcard decks (default 12) or of one chapter
// node content-engine/next.mjs --mark-cards <slug> <-|draft|live> [cards] [codes covered/total] [answered/total]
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

// ---- Full mocks: docs/ICG-MOCKS.md holds the tracker and the paper map.
const mocksText = read('docs/ICG-MOCKS.md');
const mocks = rows(mocksText.split('## Paper map')[0]).filter((r) => /^\d+$/.test(r[0])).map(([n, status, theme]) => ({ n: Number(n), status, theme }));
if (args[0] === '--mark-mock') {
  const [, n, status] = args;
  const m = mocks.find((x) => x.n === Number(n));
  if (!m || !['-', 'building', 'draft', 'live'].includes(status)) throw new Error('usage: --mark-mock <n> <-|building|draft|live>');
  fs.writeFileSync(root + 'docs/ICG-MOCKS.md', mocksText.replace(`| ${m.n} | ${m.status} | ${m.theme} |`, () => `| ${m.n} | ${status} | ${m.theme} |`));
  console.log(`mock ${m.n} -> ${status}`);
  process.exit(0);
}

// ---- Short notes: docs/ICG-NOTES.md holds the tracker.
const notesText = read('docs/ICG-NOTES.md');
const afcat = JSON.parse(read('content-engine/afcat/evidence.json')).papers.filter((p) => p.source === 'response-sheet-copy');
const notes = rows(notesText).filter((r) => /^\d+$/.test(r[0])).map(([n, name, slug, status, open, topic]) => ({
  n: Number(n), name, slug, status, open, topic,
  trend: afcat.map((p) => topic.split(' + ').reduce((sum, t) => sum + (p.chapters[t] || []).length, 0)),
}));
if (args[0] === '--mark-notes') {
  const [, slug, status, open] = args;
  const c = notes.find((x) => x.slug === slug);
  if (!c || !['-', 'draft', 'live'].includes(status) || (open && !/^\d+\/\d+$/.test(open))) throw new Error('usage: --mark-notes <slug> <-|draft|live> [answered/total]');
  fs.writeFileSync(root + 'docs/ICG-NOTES.md', notesText.split('\n').map((line) =>
    line.startsWith(`| ${c.n} | `) ? `| ${c.n} | ${c.name} | ${c.slug} | ${status} | ${open || c.open} | ${c.topic} |` : line).join('\n'));
  console.log(`notes ${slug} -> ${status}${open ? ` (open book ${open})` : ''}`);
  process.exit(0);
}

// ---- Flashcards: docs/ICG-FLASHCARDS.md holds the tracker (docs/ICG-FLASHCARDS-PLAN.md is the pipeline).
const cardsText = read('docs/ICG-FLASHCARDS.md');
const decks = rows(cardsText).filter((r) => /^\d+$/.test(r[0])).map(([n, name, slug, status, category, count, codes, open, checked]) => {
  const topic = notes.find((x) => x.slug === slug)?.topic || '-';
  return {
    n: Number(n), name, slug, status, category, count, codes, open, checked, topic,
    trend: afcat.map((p) => topic.split(' + ').reduce((sum, t) => sum + (p.chapters[t] || []).length, 0)),
  };
});
if (decks.length !== 60) throw new Error('docs/ICG-FLASHCARDS.md table changed shape');
if (args[0] === '--mark-cards') {
  const [, slug, status, count, codes, open] = args;
  const d = decks.find((x) => x.slug === slug);
  const okFrac = (v) => !v || /^\d+\/\d+$/.test(v);
  if (!d || !['-', 'draft', 'live'].includes(status) || (count && !/^\d+$/.test(count)) || !okFrac(codes) || !okFrac(open)) {
    throw new Error('usage: --mark-cards <slug> <-|draft|live> [cards] [codes covered/total] [answered/total]');
  }
  const checked = status === '-' ? '-' : new Date().toISOString().slice(0, 10);
  fs.writeFileSync(root + 'docs/ICG-FLASHCARDS.md', cardsText.split('\n').map((line) =>
    line.startsWith(`| ${d.n} | `)
      ? `| ${d.n} | ${d.name} | ${d.slug} | ${status} | ${d.category} | ${count || d.count} | ${codes || d.codes} | ${open || d.open} | ${checked} |`
      : line).join('\n'));
  console.log(`cards ${slug} -> ${status}${count ? ` (${count} cards, codes ${codes || d.codes}, open book ${open || d.open})` : ''}`);
  process.exit(0);
}

// Chapters with the most model-paper questions come first.
const ordered = [...chapters].sort((a, b) => blueprint.get(b.n).count - blueprint.get(a.n).count || a.n - b.n);
const pending = ordered.flatMap((c) => [1, 2].filter((s) => c.status[s - 1] === '-').map((set) => ({ ...c, set })));
if (args[0] === '--status') {
  console.log(`done ${120 - pending.length}/120 sets, pending ${pending.length}`);
  console.log(`short notes: ${notes.filter((x) => x.status !== '-').length}/60`);
  console.log(`flashcard decks: ${decks.filter((x) => x.status !== '-').length}/60`);
  console.log(`full mocks: ${mocks.map((m) => `${m.n} ${m.status}`).join(', ')}`);
  process.exit(0);
}

// The given letters in a fixed, mixed order per seed; never 3 of the same letter in a row.
function letters(seedText, pool = 'AAAAABBBBBCCCCCDDDDD') {
  let seed = [...seedText].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
  const a = [...pool];
  do {
    for (let i = a.length - 1; i > 0; i -= 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((seed / 2 ** 32) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  } while (/(.)\1\1/.test(a.join('')));
  return a.join('');
}

function mockSlots(n) {
  const cards = new Map(Object.values(SUBJECT_FILES).flatMap((f) => rows(read(`content-engine/subjects/${f}.md`))).map((r) => [r[0], r]));
  const map = rows(mocksText.split('## Paper map')[1]).filter((r) => /^\d+$/.test(r[0]));
  return Object.keys(SUBJECT_FILES).map((name, si) => {
    const slots = map.flatMap(([num, slug, q, rotation]) => {
      const c = chapters.find((x) => x.n === Number(num));
      if (c?.slug !== slug) throw new Error(`ICG-MOCKS.md: ${num} is not ${slug}`);
      if (c.subject !== name) return [];
      const angles = rotation ? rotation.split(';').map((x) => x.trim())
        : cards.get(slug).slice(1).flatMap((card) => card.replace(/^2026: /, '').split(/, (?=\d+ )/)).filter((x) => /^\d+ /.test(x)).map((x) => x.replace(/^\d+ /, ''));
      // Spread the slots over the whole chapter and shift by one per mock.
      const [size, need] = [angles.length, Number(q)];
      const at = (k) => (size > need ? n - 1 + k * Math.floor(size / need) : k) % size;
      return Array.from({ length: need }, (_, k) => ({ chapter: slug, angle: angles[at(k)] }));
    });
    const extra = 'ABCD'[(n + si) % 4];
    const key = letters(`mock${n}s${si}`, 'AAAAAABBBBBBCCCCCCDDDDDD' + extra);
    const level = letters(`level${n}s${si}`, 'EEEEEEEEEMMMMMMMMMMMMHHHH');
    return { name, slots: slots.map((x, i) => ({ ...x, q: si * 25 + i + 1, letter: key[i], level: { E: 'Easy', M: 'Moderate', H: 'Hard' }[level[i]] })) };
  });
}

function printNotes(arg) {
  const total = (x) => x.trend.reduce((a, b) => a + b, 0);
  const queue = notes.filter((x) => x.status === '-')
    .sort((a, b) => blueprint.get(b.n).count - blueprint.get(a.n).count || total(b) - total(a) || a.n - b.n);
  const named = notes.find((x) => x.slug === arg);
  if (arg && !named && !/^[1-5]$/.test(arg)) throw new Error(`unknown chapter "${arg}" (or a count from 1 to 5)`);
  const batch = named ? [named] : queue.slice(0, Number(arg) || 1);
  if (!batch.length) { console.log('All 60 short notes are made. Next: flashcards (types/flashcards.md).'); return; }
  const done = new Set();
  const once = (text) => { if (!done.has(text)) { done.add(text); console.log(text); } };
  ['content-engine/core.md', `content-engine/exams/${EXAM}.md`, 'content-engine/types/short-notes.md'].forEach((p) => once(read(p)));
  for (const x of batch) {
    const c = chapters.find((y) => y.n === x.n);
    const text = read(`content-engine/subjects/${SUBJECT_FILES[c.subject]}.md`);
    once(text.split('## Chapter cards')[0]);
    const card = rows(text).find((r) => r[0] === c.slug);
    const items = [1, 2].flatMap((set) => card[set].replace(/^2026: /, '').split(/, (?=\d+ )/).filter((y) => /^\d+ /.test(y))
      .map((y, i) => ({ code: set * 100 + i + 1, name: y.replace(/^\d+ /, '') })));
    const bp = blueprint.get(c.n);
    console.log(`## TASK: short note, ${c.name}
slug: ${EXAM}-${c.slug}-notes
subject: ${c.subject}
chapter and title: ${c.name}
is_free: ${c.n <= 5}
official GD model paper: ${bp.count} question(s): ${bp.types}
AFCAT 2026, questions per shift (3 shifts): ${x.topic === '-' ? 'no matching topic' : `${x.trend.join(', ')} (${x.topic})`}
must cover:
${items.map((y) => `  ${y.code} ${y.name}`).join('\n')}
codes: ${items.map((y) => y.code).join(',')}
`);
  }
  console.log('One note at a time: sql/notes-questions.sql, write, attack, sql/insert-notes.sql, sql/verify-notes.sql, --mark-notes.');
}
function printCards(arg) {
  const total = (x) => x.trend.reduce((a, b) => a + b, 0);
  const queue = decks.filter((x) => x.status === '-')
    .sort((a, b) => blueprint.get(b.n).count - blueprint.get(a.n).count || total(b) - total(a) || a.n - b.n);
  const named = decks.find((x) => x.slug === arg);
  if (arg && !named && !/^([1-9]|1[0-2])$/.test(arg)) throw new Error(`unknown chapter "${arg}" (or a count from 1 to 12)`);
  const batch = named ? [named] : queue.slice(0, Number(arg) || 12);
  if (!batch.length) { console.log('All 60 flashcard decks are made. Next: see docs/HANDOFF.md.'); return; }
  const done = new Set();
  const once = (text) => { if (!done.has(text)) { done.add(text); console.log(text); } };
  ['content-engine/core.md', `content-engine/exams/${EXAM}.md`, 'content-engine/types/flashcards.md'].forEach((p) => once(read(p)));
  for (const x of batch) {
    const c = chapters.find((y) => y.n === x.n);
    const text = read(`content-engine/subjects/${SUBJECT_FILES[c.subject]}.md`);
    once(text.split('## Chapter cards')[0]);
    const card = rows(text).find((r) => r[0] === c.slug);
    const items = [1, 2].flatMap((set) => card[set].replace(/^2026: /, '').split(/, (?=\d+ )/).filter((y) => /^\d+ /.test(y))
      .map((y, i) => ({ code: set * 100 + i + 1, name: y.replace(/^\d+ /, '') })));
    const bp = blueprint.get(c.n);
    console.log(`## TASK: flashcard deck, ${c.name}
slug: ${EXAM}-${c.slug}-cards
title and chapter: ${c.name}
subject: ${c.subject}
category: ${x.category}
is_free: ${c.n <= 5}
note to align with (no contradiction allowed): ${EXAM}-${c.slug}-notes
official GD model paper: ${bp.count} question(s): ${bp.types}
AFCAT 2026, questions per shift (3 shifts): ${x.topic === '-' ? 'no matching topic' : `${x.trend.join(', ')} (${x.topic})`}
must cover, at least 2 cards each:
${items.map((y) => `  ${y.code} ${y.name}`).join('\n')}
codes: ${items.map((y) => y.code).join(',')}
`);
  }
  console.log('One deck at a time: sql/cards-questions.sql, write, blind answer + attack, check-cards.mjs, sql/insert-cards.sql, sql/verify-cards.sql, --mark-cards.');
}
if (args[0] === 'cards') { printCards(args[1]); process.exit(0); }

if (args[0] === 'notes') { printNotes(args[1]); process.exit(0); }

if (args[0] === 'mock' || !pending.length) {
  const m = args[1] ? mocks.find((x) => x.n === Number(args[1])) : mocks.find((x) => ['building', '-'].includes(x.status));
  if (!m) {
    if (notes.some((x) => x.status === '-')) printNotes(args[0] === 'mock' ? '1' : args[0] || '4');
    else printCards(args[0] === 'mock' ? '4' : args[0] || '4');
    process.exit(0);
  }
  const sections = mockSlots(m.n);
  if (args[2] !== 'slots') {
    ['content-engine/core.md', `content-engine/exams/${EXAM}.md`, 'content-engine/types/full-mock.md'].forEach((p) => console.log(read(p)));
    Object.values(SUBJECT_FILES).forEach((f) => console.log(read(`content-engine/subjects/${f}.md`).split('## Chapter cards')[0]));
  }
  console.log(`## TASK: ICG CGCAT Full Mock ${m.n} (status ${m.status})\nslug: ${EXAM}-full-mock-${m.n}\ncurrent affairs: ${m.theme}`);
  if (m.status === 'building') console.log('Some sections are already saved: check total_questions in the database and continue with the next section.');
  for (const s of sections) {
    console.log(`\n### ${s.name}`);
    s.slots.forEach((x) => console.log(`${x.q}. ${x.chapter} | ${x.angle} | ${x.level} | ${x.letter}`));
    console.log(`chapters: ${s.slots.map((x) => x.chapter).join(',')}`);
  }
  console.log('\nPer section: sql/insert-mock.sql, blind solve, sql/verify-mock.sql. Then --mark-mock.');
  process.exit(0);
}

const count = Math.min(Number(args[0]) || 2, 2);
const batch = pending.slice(0, count);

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
