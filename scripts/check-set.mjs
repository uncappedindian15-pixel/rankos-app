// Usage: node scripts/check-set.mjs set.json [earlier-sets.json ...]
// Checks questions_json of the first file; later files are only used to find repeats.
// It checks form, not facts: answers must still be re-solved and facts sourced.
import fs from 'node:fs';

const [file, ...others] = process.argv.slice(2);
if (!file) { console.error('usage: node scripts/check-set.mjs set.json [earlier.json ...]'); process.exit(2); }
const load = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const qs = load(file);
const errors = [];
const seen = new Map();
for (const f of others) for (const q of load(f)) seen.set(norm(q.question?.en), f);

if (!Array.isArray(qs) || qs.length !== 20) errors.push(`expected 20 questions, got ${qs?.length}`);
const ids = new Set();
const letters = [0, 0, 0, 0];
const LIMITS = { short_trick: 180, detailed: 450, exam_trap: 220 };

for (const [i, q] of qs.entries()) {
  const at = `Q${i + 1}`;
  if (!q.id || ids.has(q.id)) errors.push(`${at}: missing or repeated id`);
  ids.add(q.id);
  if (![0, 1, 2, 3].includes(q.correct_index)) errors.push(`${at}: correct_index`);
  else letters[q.correct_index] += 1;
  if (!['Easy', 'Moderate', 'Hard'].includes(q.difficulty)) errors.push(`${at}: difficulty`);
  for (const lang of ['en', 'hi']) {
    const opts = q.options?.[lang];
    if (!Array.isArray(opts) || opts.length !== 4 || new Set(opts.map((o) => String(o).trim())).size !== 4) errors.push(`${at}: options.${lang} need 4 different values`);
    if (!q.question?.[lang]?.trim()) errors.push(`${at}: question.${lang} empty`);
    for (const [key, max] of Object.entries(LIMITS)) {
      const text = q.solution?.[key]?.[lang]?.trim();
      if (!text) errors.push(`${at}: ${key}.${lang} empty`);
      else if (text.length > max) errors.push(`${at}: ${key}.${lang} is ${text.length} chars (max ${max})`);
    }
  }
  // English-subject questions keep the English sentence in the Hindi stem, so only solutions are strict.
  for (const key of Object.keys(LIMITS)) {
    if (!/[\u0900-\u097F]/.test(q.solution?.[key]?.hi || '')) errors.push(`${at}: ${key}.hi has no Hindi`);
  }
  const stem = norm(q.question?.en);
  if (seen.has(stem)) errors.push(`${at}: repeats a question in ${seen.get(stem)}`);
  seen.set(stem, file);
}
if (letters.some((n) => n < 3 || n > 7)) errors.push(`answer letters unbalanced A/B/C/D = ${letters.join('/')}`);

console.log(errors.length ? errors.join('\n') : `OK: ${qs.length} questions, answers A/B/C/D = ${letters.join('/')}`);
process.exit(errors.length ? 1 : 0);
