// Checks a short note before upload. The note stays OUTSIDE the repo (public): e.g. /tmp/n/<chapter-slug>.json
//   node content-engine/check-note.mjs /tmp/n/<chapter-slug>.json "<codes line of its task>"
// Input: the short form of sql/insert-notes.sql ("text":["english","hindi"]). Writes <chapter-slug>.full.json next to it and
// prints the md5 the row must have: SELECT md5(content_json::text) FROM public.notes WHERE slug='icg-cgcat-<chapter-slug>-notes'
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [file, codesArg = ''] = process.argv.slice(2);
if (!file) throw new Error('usage: check-note.mjs <slug>.json "101,102,201"');
const slug = path.basename(file, '.json');
const raw = fs.readFileSync(file, 'utf8');
const bad = [];
if (raw.includes('$j$')) bad.push('text contains $j$');

// Same rule as insert-notes.sql: every list of exactly two plain strings is an English/Hindi pair.
const expand = (v) => {
  if (Array.isArray(v)) {
    if (v.length === 2 && v.every((x) => typeof x === 'string')) return { en: v[0], hi: v[1] };
    return v.map(expand);
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, expand(x)]));
  return v;
};
const note = { ...expand(JSON.parse(raw)), chapter_slug: slug };

const texts = [];
const add = (name, max, v) => {
  if (typeof v === 'string') texts.push({ name, max, en: v, hi: v });
  else if (v && typeof v.en === 'string' && typeof v.hi === 'string') texts.push({ name, max, ...v });
  else bad.push(`${name}: text missing or not [english, hindi]`);
};
const list = (name, v) => {
  if (v === undefined) return [];
  if (Array.isArray(v)) return v;
  bad.push(`${name}: a list of two plain strings became one text; use pairs`);
  return [];
};

add('exam_lens', 260, note.exam_lens);
add('summary', 420, note.summary);
const covered = new Set();
const sections = list('sections', note.sections);
sections.forEach((s, i) => {
  const n = `S${i + 1}`;
  for (const [k, max] of [['heading', 45], ['core_concept', 420], ['short_trick', 220], ['exam_trap', 220]]) add(`${n} ${k}`, max, s[k]);
  if (!['official', 'afcat', 'syllabus'].includes(s.evidence)) bad.push(`${n}: evidence`);
  (s.covers || []).forEach((c) => covered.add(Number(c)));
  const formulas = list(`${n} formulas`, s.formulas);
  if (formulas.length > 8) bad.push(`${n}: over 8 formulas`);
  formulas.forEach((x, j) => add(`${n} formula ${j + 1}`, 120, x));
  if (s.example) { add(`${n} example q`, 200, s.example.q); add(`${n} example a`, 260, s.example.a); }
  if (s.table) {
    const head = list(`${n} table head`, s.table.head);
    const rows = list(`${n} table rows`, s.table.rows);
    if (head.length < 2 || head.length > 4 || rows.length > 10) bad.push(`${n}: table size`);
    head.forEach((x) => add(`${n} table head`, 60, x));
    rows.forEach((row, j) => {
      const cells = list(`${n} table row ${j + 1}`, row);
      if (cells.length !== head.length) bad.push(`${n}: table row ${j + 1} has ${cells.length} cells`);
      cells.forEach((x) => add(`${n} table row ${j + 1}`, 60, x));
    });
  }
});
if (sections.length < 4 || sections.length > 6) bad.push('sections must be 4-6');
const quick = list('quick_check', note.quick_check);
if (quick.length < 5 || quick.length > 6) bad.push('quick_check must be 5-6');
quick.forEach((x, i) => { add(`check ${i + 1} q`, 160, x.q); add(`check ${i + 1} a`, 160, x.a); });
if (!note.sources || !note.checked_on) bad.push('sources or checked_on missing');
const codes = (codesArg.match(/\d+/g) || []).map(Number);
if (!codes.length) bad.push('no codes given: coverage not checked');
codes.filter((c) => !covered.has(c)).forEach((c) => bad.push(`not covered: ${c}`));

const HINDI = /[\u0900-\u097f]/;
const BANNED = /\$|guarantee|100% (sure|expected)|every year|will definitely|as we know|गारंटी|ज़रूर आएगा|हर साल/i;
const size = (s) => [...s].length;
const numbers = (s) => (s.match(/[0-9]+(?:[.,][0-9]+)*/g) || []).sort().join(' ');
for (const { name, max, en, hi } of texts) {
  if (!en.trim() || !hi.trim()) bad.push(`${name}: empty`);
  if (size(en) > max) bad.push(`${name}: en ${size(en)} > ${max}`);
  if (size(hi) > max * 1.2) bad.push(`${name}: hi ${size(hi)} > ${Math.round(max * 1.2)}`);
  if (HINDI.test(en)) bad.push(`${name}: Hindi script in English`);
  if (!/formula|table|example|check/.test(name) && !HINDI.test(hi)) bad.push(`${name}: no Hindi in Hindi`);
  if (en.split('\n').length !== hi.split('\n').length) bad.push(`${name}: line count differs`);
  if (numbers(en) !== numbers(hi)) bad.push(`${name}: numbers differ (${numbers(en)} | ${numbers(hi)})`);
  if (BANNED.test(en + hi)) bad.push(`${name}: banned word or $`);
  for (const s of [en, hi]) if ((s.split('**').length - 1) % 2 || s.replaceAll('**', '').includes('*')) bad.push(`${name}: bold marks`);
}
const total = (k) => texts.reduce((sum, t) => sum + size(t[k]), 0);
if (total('en') < 3500 || total('en') > 6500) bad.push(`whole note ${total('en')} characters, allowed 3500-6500`);

// Postgres prints jsonb with keys sorted by byte length, then bytes, and a space after ':' and ','.
const byKey = (a, b) => Buffer.byteLength(a) - Buffer.byteLength(b) || Buffer.compare(Buffer.from(a), Buffer.from(b));
const jsonb = (v) => {
  if (Array.isArray(v)) return `[${v.map(jsonb).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort(byKey).map((k) => `${JSON.stringify(k)}: ${jsonb(v[k])}`).join(', ')}}`;
  return JSON.stringify(v);
};
fs.writeFileSync(path.join(path.dirname(file), `${slug}.full.json`), JSON.stringify(note, null, 1));
console.log(`${slug}: en ${total('en')}, hi ${total('hi')} characters\nmd5 ${crypto.createHash('md5').update(jsonb(note)).digest('hex')}`);
console.log(bad.length ? `PROBLEMS\n- ${bad.join('\n- ')}` : 'OK');
process.exitCode = bad.length ? 1 : 0;
