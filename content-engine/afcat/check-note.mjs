// World-class AFCAT chapter-wise short-note validator, 100-pt quality scorer, MD5 checker & SQL emitter.
// NEVER touches ICG files. Always keep drafts OUTSIDE the repo (e.g. /tmp/afcat/notes/<slug>.json).
//
// Usage:
//   node content-engine/afcat/check-note.mjs /tmp/afcat/notes/<slug>.json [--bank <questions.json>] [--sql] [--codes 101,102]
//
// Accepts BOTH shorthand ["en","hi"] pairs AND full { "en": "...", "hi": "..." } objects.
// Writes <slug>.full.json next to input; with --sql also writes <slug>.insert.sql ready for Supabase.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const PLAN = JSON.parse(fs.readFileSync(path.join(root, 'content-engine/afcat/notes-plan.json'), 'utf8'));
const BY_SLUG = new Map(PLAN.chapters.map((c) => [c.slug, c]));

const argv = process.argv.slice(2);
const file = argv.find((a) => !a.startsWith('--'));
if (!file) {
  console.error('usage: check-note.mjs <slug>.json [--bank <questions.json>] [--sql] [--codes 101,102]');
  process.exit(1);
}
const getOpt = (flag) => {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : null;
};
const bankFile = getOpt('--bank');
const codesOverride = getOpt('--codes');
const emitSql = argv.includes('--sql');

const slug = path.basename(file, '.json').replace(/\.full$/, '');
const spec = BY_SLUG.get(slug);
if (!spec) {
  console.error(`Unknown AFCAT chapter slug "${slug}". Filename must be <chapter-slug>.json (see notes-plan.json).`);
  process.exit(1);
}

const raw = fs.readFileSync(file, 'utf8');
const bad = [];
const warns = [];

if (raw.includes('$j$')) bad.push('text contains SQL delimiter $j$');
if (/<script\b|javascript:/i.test(raw)) bad.push('unsafe HTML/script detected');
if (/^\s*```/.test(raw)) bad.push('markdown fence found; file must be raw JSON');

let parsed;
try {
  parsed = JSON.parse(raw);
} catch (e) {
  console.error(`JSON syntax error: ${e.message}`);
  process.exit(1);
}

// Expand shorthand ["en", "hi"] pairs to { en, hi } without breaking real objects.
const expand = (v) => {
  if (Array.isArray(v)) {
    if (v.length === 2 && v.every((x) => typeof x === 'string')) return { en: v[0], hi: v[1] };
    return v.map(expand);
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, expand(x)]));
  return v;
};

const note = { ...expand(parsed), chapter_slug: slug };

// Collect bilingual texts for validation
const texts = [];
const addText = (name, max, v, requireHindi = true) => {
  if (typeof v === 'string') texts.push({ name, max, en: v, hi: v, requireHindi: false });
  else if (v && typeof v.en === 'string' && typeof v.hi === 'string') texts.push({ name, max, en: v.en, hi: v.hi, requireHindi });
  else bad.push(`${name}: missing or not {en, hi} / [en, hi]`);
};
const asArray = (name, v) => {
  if (v === undefined || v === null) return [];
  if (Array.isArray(v)) return v;
  bad.push(`${name}: must be an array (avoid bare 2-string array shorthand)`);
  return [];
};

if (!Number.isInteger(note.estimated_read_mins) || note.estimated_read_mins < 4 || note.estimated_read_mins > 7) {
  bad.push('estimated_read_mins must be an integer 4-7');
}

addText('exam_lens', 280, note.exam_lens, true);
addText('summary', 450, note.summary, true);

const sections = asArray('sections', note.sections);
if (sections.length < spec.min_sections || sections.length > spec.max_sections) {
  bad.push(`sections count ${sections.length} outside ${spec.min_sections}-${spec.max_sections}`);
}

const covered = new Set();
let exampleCount = 0;
let tableCount = 0;
let diagramCount = 0;
let formulasTotal = 0;
let trickTrapOk = 0;

const SVG_PREFIX = 'data:image/svg+xml;base64,';
const PNG_PREFIX = 'data:image/png;base64,';

sections.forEach((s, i) => {
  const n = `S${i + 1}`;
  addText(`${n} heading`, 50, s.heading, true);
  addText(`${n} core_concept`, 460, s.core_concept, true);
  addText(`${n} short_trick`, 240, s.short_trick, true);
  addText(`${n} exam_trap`, 240, s.exam_trap, true);
  if (s.short_trick && s.exam_trap) trickTrapOk += 1;
  if (!['official', 'afcat', 'syllabus'].includes(s.evidence)) bad.push(`${n}: invalid evidence "${s.evidence}"`);
  asArray(`${n} covers`, s.covers).forEach((c) => covered.add(Number(c)));

  const formulas = asArray(`${n} formulas`, s.formulas);
  if (formulas.length > 8) bad.push(`${n}: over 8 formulas`);
  formulasTotal += formulas.length;
  formulas.forEach((f, j) => addText(`${n} formula ${j + 1}`, 130, f, false));

  if (s.example) {
    exampleCount += 1;
    addText(`${n} example q`, 220, s.example.q, false);
    addText(`${n} example a`, 300, s.example.a, false);
  }

  if (s.table) {
    tableCount += 1;
    const head = asArray(`${n} table head`, s.table.head);
    const rows = asArray(`${n} table rows`, s.table.rows);
    if (head.length < 2 || head.length > 4 || rows.length < 2 || rows.length > 10) {
      bad.push(`${n}: table must be 2-4 cols x 2-10 rows`);
    }
    head.forEach((h, j) => addText(`${n} table head ${j + 1}`, 65, h, false));
    rows.forEach((row, r) => {
      const cells = asArray(`${n} table row ${r + 1}`, row);
      if (cells.length !== head.length) bad.push(`${n}: table row ${r + 1} has ${cells.length} cells (expected ${head.length})`);
      cells.forEach((cell) => addText(`${n} table row ${r + 1}`, 65, cell, false));
    });
  }

  if (s.image_url !== undefined && s.image_url !== '') {
    const uri = String(s.image_url);
    if (/[\r\n]/.test(uri)) bad.push(`${n} image_url contains newline`);
    if (uri.startsWith(SVG_PREFIX)) {
      const decoded = Buffer.from(uri.slice(SVG_PREFIX.length), 'base64').toString('utf8');
      if (!/^<svg\b[\s\S]*<\/svg>\s*$/.test(decoded)) bad.push(`${n} image_url base64 does not decode to valid <svg>...</svg>`);
      else diagramCount += 1;
    } else if (uri.startsWith(PNG_PREFIX) || /^https:\/\//.test(uri)) {
      diagramCount += 1;
    } else {
      bad.push(`${n} image_url must be base64 SVG/PNG data URI or https:// URL`);
    }
    if (s.diagram_caption) addText(`${n} diagram_caption`, 140, s.diagram_caption, true);
  }
});

const quick = asArray('quick_check', note.quick_check);
if (quick.length < spec.min_quick_check || quick.length > spec.max_quick_check) {
  bad.push(`quick_check count ${quick.length} outside ${spec.min_quick_check}-${spec.max_quick_check}`);
}
const qcSeen = new Set();
quick.forEach((item, i) => {
  addText(`check ${i + 1} q`, 180, item.q, false);
  addText(`check ${i + 1} a`, 180, item.a, false);
  const norm = String(item.q?.en || item.q || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (norm && qcSeen.has(norm)) bad.push(`check ${i + 1}: duplicate quick_check question`);
  qcSeen.add(norm);
});

// Coverage against notes-plan.json (or --codes override)
const requiredCodes = codesOverride
  ? (codesOverride.match(/\d+/g) || []).map(Number)
  : spec.must_cover.map((m) => m.code);
const missingCodes = requiredCodes.filter((c) => !covered.has(c));
missingCodes.forEach((c) => bad.push(`must_cover code not covered: ${c}`));

// Chapter-type structural requirements
if (exampleCount < spec.min_examples) {
  bad.push(`worked examples ${exampleCount} < required ${spec.min_examples} for ${slug}`);
}
if (tableCount < spec.min_tables && !(spec.min_tables === 2 && tableCount >= 1 && formulasTotal >= 4)) {
  bad.push(`comparison tables ${tableCount} < required ${spec.min_tables} for ${slug}`);
}
if (spec.requires_diagram && diagramCount === 0) {
  warns.push(`visual chapter "${slug}" has 0 SVG diagrams; add at least one self-drawn SVG for top quality`);
}

// Sources & ISO checked_on date
if (!/^\d{4}-\d{2}-\d{2}$/.test(String(note.checked_on || ''))) {
  bad.push('checked_on must be YYYY-MM-DD');
}
const sourceUrls = String(note.sources || '').match(/https:\/\/[^\s,;)]+/g) || [];
if (sourceUrls.length < 1) bad.push('sources must include at least one https:// primary URL');
if (spec.dated_facts && sourceUrls.length < 2) warns.push('dated GA chapter recommends >= 2 independent source URLs');

// Linguistic, numeric, formatting & freshness checks
const HINDI = /[\u0900-\u097f]/;
const BANNED = /\$|guarantee|100%\s*(sure|expected|chance)|every year|will definitely|as we know|गारंटी|ज़रूर आएगा|हर साल|पक्का आएगा/i;
const DATED_TERMS = /\b(currently|incumbent|latest|at present|nowadays|presently|current chief|current president|current pm)\b/i;
const AS_OF = /\bas of\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+20\d{2}\b|\bas of\s+20\d{2}\b/i;
const size = (s) => [...s].length;
const numbers = (s) => (s.match(/[0-9]+(?:[.,][0-9]+)*/g) || []).sort().join(' ');
let parityErrors = 0;
let longLineWarns = 0;
let tallBlockWarns = 0;

for (const { name, max, en, hi, requireHindi } of texts) {
  if (!en.trim() || !hi.trim()) { bad.push(`${name}: empty`); parityErrors += 1; continue; }
  if (size(en) > max) bad.push(`${name}: en ${size(en)} > ${max}`);
  if (size(hi) > Math.round(max * 1.2)) bad.push(`${name}: hi ${size(hi)} > ${Math.round(max * 1.2)}`);
  if (HINDI.test(en)) { bad.push(`${name}: Devanagari script inside English`); parityErrors += 1; }
  if (requireHindi && !HINDI.test(hi)) { bad.push(`${name}: missing Devanagari Hindi`); parityErrors += 1; }
  if (en.split('\n').length !== hi.split('\n').length) { bad.push(`${name}: line count differs (en=${en.split('\n').length}, hi=${hi.split('\n').length})`); parityErrors += 1; }
  if (numbers(en) !== numbers(hi)) { bad.push(`${name}: numbers differ (${numbers(en)} | ${numbers(hi)})`); parityErrors += 1; }
  if (BANNED.test(en + hi)) bad.push(`${name}: banned hype phrase or raw $`);
  if (spec.dated_facts && DATED_TERMS.test(en) && !AS_OF.test(en)) {
    bad.push(`${name}: time-sensitive word without "as of <Month YYYY>"`);
  }
  for (const s of [en, hi]) {
    if ((s.split('**').length - 1) % 2 || s.replaceAll('**', '').includes('*')) bad.push(`${name}: broken bold (*) markup`);
  }
  if (/core_concept|summary|exam_lens/.test(name)) {
    const lines = en.split('\n');
    if (lines.length > 7) tallBlockWarns += 1;
    if (lines.some((l) => size(l) > 140)) longLineWarns += 1;
  }
}
if (tallBlockWarns) warns.push(`${tallBlockWarns} block(s) exceed 7 lines (check 360px phone layout)`);
if (longLineWarns) warns.push(`${longLineWarns} line(s) exceed 140 chars (split for phone scanability)`);

const totalEn = texts.reduce((acc, t) => acc + size(t.en), 0);
const totalHi = texts.reduce((acc, t) => acc + size(t.hi), 0);
if (totalEn < 3500 || totalEn > 7000) bad.push(`whole note en length ${totalEn} outside 3500-7000 chars`);

// Optional anti-plagiarism check against exported chapter question bank (--bank <file>)
if (bankFile && fs.existsSync(bankFile)) {
  const bankRaw = fs.readFileSync(bankFile, 'utf8');
  const bankTokens = bankRaw.split('\n').filter((l) => l.trim().length > 25).map((l) => {
    const words = l.toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').split(/\s+/).filter((w) => w.length > 2);
    return new Set(words);
  });
  const candidates = [
    ...sections.filter((s) => s.example?.q).map((s, i) => [`S${i + 1} example`, s.example.q.en || s.example.q]),
    ...quick.map((q, i) => [`check ${i + 1}`, q.q.en || q.q]),
  ];
  for (const [label, qtext] of candidates) {
    const toks = String(qtext).toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').split(/\s+/).filter((w) => w.length > 2);
    if (toks.length < 5) continue;
    for (const bs of bankTokens) {
      const hit = toks.filter((w) => bs.has(w)).length;
      if (hit / toks.length >= 0.85) {
        bad.push(`${label}: >=85% token overlap with existing AFCAT question bank (write fresh!)`);
        break;
      }
    }
  }
}

// 100-point quality rubric score
const covScore = requiredCodes.length ? Math.round(25 * ((requiredCodes.length - missingCodes.length) / requiredCodes.length)) : 0;
const structTarget = (spec.min_examples > 0 ? (exampleCount >= spec.min_examples ? 10 : Math.round((exampleCount / spec.min_examples) * 10)) : 10)
  + (spec.min_tables > 0 ? (tableCount >= spec.min_tables ? 7 : Math.round((tableCount / spec.min_tables) * 7)) : 7)
  + (spec.requires_diagram ? (diagramCount > 0 ? 3 : 0) : 3);
const parityScore = Math.max(0, 20 - parityErrors * 4);
const clarityScore = (totalEn >= 3500 && totalEn <= 7000 ? 9 : 3) + (longLineWarns === 0 ? 3 : 1) + (tallBlockWarns === 0 ? 3 : 1);
const recallScore = (trickTrapOk === sections.length && sections.length > 0 ? 5 : 2) + (quick.length >= 5 && quick.length <= 6 ? 5 : 2);
const freshScore = (sourceUrls.length >= (spec.dated_facts ? 2 : 1) ? 5 : (sourceUrls.length >= 1 ? 3 : 0))
  + (/^\d{4}-\d{2}-\d{2}$/.test(String(note.checked_on || '')) ? 5 : 0);
const totalScore = covScore + structTarget + parityScore + clarityScore + recallScore + freshScore;

// Canonical Postgres jsonb text representation for exact MD5 verification
const byKey = (a, b) => Buffer.byteLength(a) - Buffer.byteLength(b) || Buffer.compare(Buffer.from(a), Buffer.from(b));
const jsonb = (v) => {
  if (Array.isArray(v)) return `[${v.map(jsonb).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort(byKey).map((k) => `${JSON.stringify(k)}: ${jsonb(v[k])}`).join(', ')}}`;
  return JSON.stringify(v);
};
const md5 = crypto.createHash('md5').update(jsonb(note)).digest('hex');

const outDir = path.dirname(file);
const fullPath = path.join(outDir, `${slug}.full.json`);
fs.writeFileSync(fullPath, JSON.stringify(note, null, 2));

if (emitSql && bad.length === 0) {
  const escSql = (s) => String(s).replaceAll("'", "''");
  const sql = `-- Generated by content-engine/afcat/check-note.mjs (hidden draft, never overwrites published)\n`
    + `INSERT INTO public.notes AS n (slug, exam_id, subject, chapter, title, content_json, is_free, is_published)\n`
    + `VALUES (\n`
    + `  'afcat-${slug}-notes',\n`
    + `  'afcat',\n`
    + `  '${escSql(spec.subject)}',\n`
    + `  '${escSql(spec.name)}',\n`
    + `  '${escSql(spec.name)}',\n`
    + `  $j$${JSON.stringify(note)}$j$::jsonb,\n`
    + `  ${spec.is_free},\n`
    + `  false\n`
    + `)\n`
    + `ON CONFLICT (slug) DO UPDATE SET\n`
    + `  content_json = excluded.content_json,\n`
    + `  subject = excluded.subject,\n`
    + `  chapter = excluded.chapter,\n`
    + `  title = excluded.title,\n`
    + `  is_free = excluded.is_free,\n`
    + `  version = n.version + 1,\n`
    + `  updated_at = now()\n`
    + `WHERE NOT n.is_published\n`
    + `RETURNING slug, version, is_free, is_published, md5(content_json::text) AS db_md5, (md5(content_json::text) = '${md5}') AS md5_ok;\n`;
  fs.writeFileSync(path.join(outDir, `${slug}.insert.sql`), sql);
}

console.log(`${slug} (Tier ${spec.tier}, #${spec.n}, ${spec.is_free ? 'FREE' : 'PAID'})`);
console.log(`en ${totalEn} chars | hi ${totalHi} chars | sections ${sections.length} | tables ${tableCount} | examples ${exampleCount} | diagrams ${diagramCount} | checks ${quick.length}`);
console.log(`score ${totalScore}/100 [coverage ${covScore}/25 | struct ${structTarget}/20 | parity ${parityScore}/20 | clarity ${clarityScore}/15 | recall ${recallScore}/10 | sources ${freshScore}/10]`);
console.log(`md5 ${md5}`);
if (warns.length) console.log(`WARNINGS\n- ${warns.join('\n- ')}`);
console.log(bad.length ? `PROBLEMS\n- ${bad.join('\n- ')}` : 'OK');
process.exitCode = bad.length ? 1 : 0;
