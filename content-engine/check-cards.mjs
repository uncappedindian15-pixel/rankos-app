// Checks a 25-card flashcard deck before upload. The deck stays OUTSIDE the repo (public): e.g. /tmp/c/<chapter-slug>.json
//   node content-engine/check-cards.mjs /tmp/c/<chapter-slug>.json "<codes line of its task>"
// Input: the short form of sql/insert-cards.sql ("text":["english","hindi"]). Writes <chapter-slug>.deck.json next to it and
// prints the md5 the row must have: SELECT md5(cards_json::text) FROM public.flashcard_decks WHERE slug='icg-<chapter-slug>-cards'
// Gates: docs/ICG-FLASHCARDS-PLAN.md §6 (E1-E12). PROBLEMS must be empty; NOTES are warnings for the writer.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [file, codesArg = ''] = process.argv.slice(2);
if (!file) throw new Error('usage: check-cards.mjs <chapter-slug>.json "101,102,201"');
const slug = path.basename(file, '.json');
const raw = fs.readFileSync(file, 'utf8');
const bad = [];
const warn = [];
if (raw.includes('$j$')) bad.push('text contains $j$');

// Same rule as insert-cards.sql: every list of exactly two plain strings is an English/Hindi pair.
const expand = (v) => {
  if (Array.isArray(v)) {
    if (v.length === 2 && v.every((x) => typeof x === 'string')) return { en: v[0], hi: v[1] };
    return v.map(expand);
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, expand(x)]));
  return v;
};
const deck = expand(JSON.parse(raw));
const cards = Array.isArray(deck.cards) ? deck.cards : [];
if (!Array.isArray(deck.cards)) bad.push('cards: not a list');
if (cards.length !== 25) bad.push(`cards: ${cards.length}, must be 25`);
if (!['formula', 'vocab', 'gk'].includes(deck.category)) bad.push(`category: ${deck.category}, must be formula | vocab | gk`);
if (!deck.sources) bad.push('sources missing (the outside source of this deck)');
if (!/^\d{4}-\d{2}-\d{2}$/.test(deck.checked_on || '')) bad.push('checked_on: needs yyyy-mm-dd');

const CODES = (codesArg.match(/\d+/g) || []).map(Number);
if (!CODES.length) bad.push('no codes given: coverage not checked');
const TAGS = ['FORMULA', 'VALUE', 'NAME', 'DATE', 'UNIT', 'DEF', 'RULE', 'TRAP'];
const MAX = { front: 90, back: 200, hint: 90 };
const HINDI = /[\u0900-\u097f]/;
const LATIN_WORD = /[A-Za-z]{3}/;
const BANNED = /\$|guarantee|100% (sure|expected)|every year|will definitely|as we know|गारंटी|ज़रूर आएगा|हर साल/i;
const YES_NO = /^(is|are|was|were|do|does|did|can|could|has|have|had|will|would|should|shall|must)\b/i;
const size = (s) => [...s].length;
const numbers = (s) => (s.match(/[0-9]+(?:[.,][0-9]+)*/g) || []).sort().join(' ');
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// ---- every text: caps, parity, language, marks
const texts = [];
const add = (name, field, v, required = true) => {
  if (v === undefined && !required) return;
  if (v && typeof v.en === 'string' && typeof v.hi === 'string') texts.push({ name, field, ...v });
  else bad.push(`${name} ${field}: text missing or not [english, hindi]`);
};
let hintsMissing = 0;
const ids = new Set();
const seenFront = new Map();
const seenBack = new Map();
const codeCount = new Map();
const tagCount = new Map();
cards.forEach((c, i) => {
  const n = `c${String(i + 1).padStart(2, '0')}`;
  if (!c || typeof c !== 'object') { bad.push(`${n}: not an object`); return; }
  if (c.id !== n) bad.push(`${n}: id is ${c.id}, must be ${n}`);
  if (ids.has(c.id)) bad.push(`${n}: duplicate id ${c.id}`);
  ids.add(c.id);
  if (!Number.isInteger(c.code)) bad.push(`${n}: code missing`);
  else if (CODES.length && !CODES.includes(c.code)) bad.push(`${n}: code ${c.code} is not one of ${CODES.join(',')}`);
  else codeCount.set(c.code, (codeCount.get(c.code) || 0) + 1);
  if (!TAGS.includes(c.tag)) bad.push(`${n}: tag ${c.tag} not one of ${TAGS.join(' ')}`);
  else tagCount.set(c.tag, (tagCount.get(c.tag) || 0) + 1);
  if (c.hint === undefined) hintsMissing += 1;
  add(n, 'front', c.front);
  add(n, 'back', c.back);
  add(n, 'hint', c.hint, false);
});

for (const t of texts) {
  const max = MAX[t.field];
  const maxHi = Math.round(max * 1.2);
  for (const lang of ['en', 'hi']) {
    const s = t[lang];
    if (!s.trim()) { bad.push(`${t.name} ${t.field} ${lang}: empty`); continue; }
    if (size(s) > (lang === 'en' ? max : maxHi)) bad.push(`${t.name} ${t.field} ${lang}: ${size(s)} > ${lang === 'en' ? max : maxHi}`);
    if (s.includes('"')) bad.push(`${t.name} ${t.field} ${lang}: literal quote mark`);
    if (BANNED.test(s)) bad.push(`${t.name} ${t.field} ${lang}: banned word or $`);
    if ((s.split('**').length - 1) % 2 || s.replaceAll('**', '').includes('*')) bad.push(`${t.name} ${t.field} ${lang}: bold marks`);
  }
  if (HINDI.test(t.en)) bad.push(`${t.name} ${t.field}: Hindi script in English`);
  // A front stays in English only in a vocab deck (the tested word, types/flashcards.md) or when it is language-neutral
  // (a symbol, a formula). In a formula or gk deck an English sentence on the front must be asked in Hindi too.
  // A back or a hint always explains in Hindi.
  const same = norm(t.en) === norm(t.hi);
  const mirroredOk = t.field === 'front' && deck.category === 'vocab' && LATIN_WORD.test(t.en);
  if (t.field === 'front' ? !mirroredOk && !HINDI.test(t.hi) : !HINDI.test(t.hi)) {
    bad.push(`${t.name} ${t.field}: no Hindi in Hindi`);
  }
  if (t.en.split('\n').length !== t.hi.split('\n').length) bad.push(`${t.name} ${t.field}: line count differs`);
  if (numbers(t.en) !== numbers(t.hi)) bad.push(`${t.name} ${t.field}: numbers differ (${numbers(t.en)} | ${numbers(t.hi)})`);
  if (t.field === 'front') {
    if (!/[?:]$/.test(t.en.trim())) bad.push(`${t.name} front: must end with ? or :`);
    if (t.en.includes('\n')) bad.push(`${t.name} front: one line only`);
    if (YES_NO.test(t.en.trim())) bad.push(`${t.name} front: yes/no card`);
  }
  if (t.field === 'back') {
    if (t.en.split('\n').length > 2) bad.push(`${t.name} back: over 2 lines`);
    if (t.en.trim().endsWith('?')) bad.push(`${t.name} back: ends with a question mark`);
  }
  if (t.field === 'hint' && t.en.includes('\n')) bad.push(`${t.name} hint: one line only`);
  const dated = /\bas of\b|\bcurrently\b|\bat present\b|\bnowadays\b|\btoday\b/i.test(t.en + t.hi);
  if (dated && t.field === 'back' && !/as of/i.test(t.en)) bad.push(`${t.name} back: time-sensitive, needs "as of <Month Year>"`);
}

// ---- deck level: duplicates, leakage, coverage, mix
const fronts = new Map();
const backs = new Map();
for (const t of texts.filter((x) => x.field === 'front')) {
  const k = norm(t.en);
  if (fronts.has(k)) bad.push(`${fronts.get(k)} and ${t.name}: same front`);
  else fronts.set(k, t.name);
  seenFront.set(k, t.name);
}
for (const t of texts.filter((x) => x.field === 'back')) {
  const k = norm(t.en);
  if (backs.has(k)) bad.push(`${backs.get(k)} and ${t.name}: same back`);
  else backs.set(k, t.name);
  seenBack.set(k, t.name);
}
for (const t of texts.filter((x) => x.field === 'back')) {
  const k = norm(t.en);
  if (k.length < 8) continue;
  for (const [front, who] of seenFront) {
    if (who !== t.name && front.includes(k) && k.length >= 8) bad.push(`${who} front leaks the answer of ${t.name}`);
  }
}
CODES.forEach((c) => {
  const got = codeCount.get(c) || 0;
  if (got === 0) bad.push(`not covered: ${c}`);
  else if (got === 1) bad.push(`covered by one card only: ${c}`);
});
if (hintsMissing) warn.push(`${hintsMissing} card(s) without a hint`);
for (const [tag, n] of tagCount) if (n > 18) warn.push(`${n} cards tagged ${tag}`);
// A deck of nothing but rules is not recall. Facts first (DEF/NAME/VALUE/DATE/UNIT/FORMULA), 2 traps, rules in between.
const facts = ['DEF', 'NAME', 'VALUE', 'DATE', 'UNIT', 'FORMULA'].reduce((sum, tag) => sum + (tagCount.get(tag) || 0), 0);
if (facts < 12) bad.push(`only ${facts} fact cards (DEF/NAME/VALUE/DATE/UNIT/FORMULA), need 12`);
if ((tagCount.get('TRAP') || 0) < 2) bad.push('fewer than 2 TRAP cards');
if ((tagCount.get('RULE') || 0) > 15) bad.push(`${tagCount.get('RULE')} RULE cards, at most 15`);
const total = (lang) => texts.reduce((sum, t) => sum + size(t[lang]), 0);
if (total('en') < 1500 || total('en') > 5200) bad.push(`whole deck ${total('en')} characters, allowed 1500-5200`);

// Postgres prints jsonb with keys sorted by byte length, then bytes, and a space after ':' and ','.
const byKey = (a, b) => Buffer.byteLength(a) - Buffer.byteLength(b) || Buffer.compare(Buffer.from(a), Buffer.from(b));
const jsonb = (v) => {
  if (Array.isArray(v)) return `[${v.map(jsonb).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort(byKey).map((k) => `${JSON.stringify(k)}: ${jsonb(v[k])}`).join(', ')}}`;
  return JSON.stringify(v);
};
fs.writeFileSync(path.join(path.dirname(file), `${slug}.deck.json`), JSON.stringify({ ...deck, chapter_slug: slug }, null, 1));
const spread = [...codeCount.entries()].sort((a, b) => a[0] - b[0]).map(([c, n]) => `${c}:${n}`).join(' ');
console.log(`${slug}: ${cards.length} cards, en ${total('en')} / hi ${total('hi')} characters, codes ${spread}, tags ${[...tagCount.entries()].map(([t, n]) => `${t}:${n}`).join(' ')}`);
console.log(`md5 ${crypto.createHash('md5').update(jsonb(cards)).digest('hex')}`);
if (warn.length) console.log(`NOTES\n- ${warn.join('\n- ')}`);
console.log(bad.length ? `PROBLEMS\n- ${bad.join('\n- ')}` : 'OK');
process.exitCode = bad.length ? 1 : 0;
