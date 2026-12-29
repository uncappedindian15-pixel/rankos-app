// Gate for one AAI JE (ATC) PYQ product, before any database call.
// node content-engine/check-pyq.mjs /tmp/aatc/<slug>.json <product-slug>
// Prints the md5 of the payload the row must carry. PROBLEMS must be empty.
// The file stays outside the repo: this repository is public.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { EXAM_CHAPTER_REGISTRY } from '../src/core/syllabi.js';
import { EVIDENCE, SECTIONS, products, sectionById, sectionByApp, productSlots, paperCount } from './aatc/lib.mjs';

// A paper is written and gated one section at a time: --section english checks a 20-item slice.
const rawArgs = process.argv.slice(2);
const onlyIdx = rawArgs.indexOf('--section');
const onlySection = onlyIdx === -1 ? null : rawArgs[onlyIdx + 1];
// --offset <n>: how many items of the paper already sit in the row. A paper that dropped items keeps
// its real numbering, so the slice's first id cannot always be derived from the blueprint alone.
const offIdx = rawArgs.indexOf('--offset');
const offsetArg = offIdx === -1 ? null : Number(rawArgs[offIdx + 1]);
// --lost <n>: how many items of this section the paper copy does not carry at all (a chunk gap, a stem printed
// without its options). The floor is a share of what the copy offers, so it is measured after those losses.
const lostIdx = rawArgs.indexOf('--lost');
// Either a bare number (a section slice) or id=n pairs (a whole paper): --lost reasoning=4,gk=1
const lostRaw = lostIdx === -1 ? null : String(rawArgs[lostIdx + 1] || '');
const lostMap = new Map();
if (lostRaw) {
  for (const part of lostRaw.split(',').filter(Boolean)) {
    const [k, v] = part.split('=');
    const n = Number(v === undefined ? k : v);
    const id = v === undefined ? null : k;
    if (!Number.isInteger(n) || n < 0 || (id !== null && !SECTIONS.some((x) => x.id === id))) {
      process.stderr.write(`--lost expects a count or id=count pairs of real sections, got ${part}\n`);
      process.exit(2);
    }
    lostMap.set(id, (lostMap.get(id) || 0) + n);
  }
}
const lostFor = (id) => lostMap.get(id) ?? lostMap.get(null) ?? 0;
const consumed = [onlyIdx, offIdx, lostIdx].filter((i) => i !== -1).flatMap((i) => [i, i + 1]);
const [file, slug] = rawArgs.filter((a, i) => !consumed.includes(i));
if (!file || !slug) {
  process.stderr.write('usage: node content-engine/check-pyq.mjs /tmp/aatc/<slug>.json <product-slug> [--section <id>] [--offset <n>] [--lost <n>]\n');
  process.exit(2);
}
if (offIdx !== -1 && (!Number.isInteger(offsetArg) || offsetArg < 0)) {
  process.stderr.write('--offset must be a non-negative integer\n');
  process.exit(2);
}
if (lostIdx !== -1 && lostMap.has(null) && onlyIdx === -1) {
  process.stderr.write('a bare --lost count needs --section <id>; name the sections as --lost english=2,gk=1\n');
  process.exit(2);
}

const product = products().find((p) => p.slug === slug);
if (!product) {
  process.stderr.write(`unknown product ${slug}\n`);
  process.exit(2);
}
if (!fs.existsSync(file)) {
  process.stderr.write(`no file ${file}\n`);
  process.exit(2);
}

const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const questions = Array.isArray(raw) ? raw : raw.questions;
if (!Array.isArray(questions)) {
  process.stderr.write('the file must be an array of questions, or {"questions": [...]}\n');
  process.exit(2);
}

const problems = [];
const warnings = [];
const add = (where, issue) => problems.push(`${where}: ${issue}`);

const sectionOnly = onlySection ? product.sections.find((x) => x.id === onlySection) : null;
if (onlySection && !sectionOnly) {
  process.stderr.write(`unknown section ${onlySection}; this product has ${product.sections.map((x) => x.id).join(', ')}\n`);
  process.exit(2);
}
const registry = new Map(EXAM_CHAPTER_REGISTRY['aai-je-atc'].subjects.map((s) => [s.name, new Set(s.chapters.map((c) => c.slug))]));
const order = SECTIONS.map((s) => s.id);
const fullTotal = product.sections.reduce((n, s) => n + s.count, 0);
const expectedTotal = sectionOnly ? sectionOnly.count : fullTotal;
// The copy loses items; the slice can never hold more than the copy offers, so measure the floor against that.
const sectionCap = sectionOnly ? expectedTotal - lostFor(sectionOnly.id) : expectedTotal;
if (sectionOnly && sectionCap < 1) {
  process.stderr.write(`--lost ${lostFor(sectionOnly.id)} leaves nothing of a ${expectedTotal}-item section\n`);
  process.exit(2);
}
// Items of a section start after every earlier section of the paper, so ids stay global.
const idOffset = sectionOnly
  ? (offsetArg ?? product.sections.slice(0, product.sections.findIndex((x) => x.id === sectionOnly.id)).reduce((n, s) => n + s.count, 0))
  : 0;
const plan = sectionOnly
  ? Array.from({ length: sectionOnly.count }, () => sectionOnly.id)
  : product.sections.flatMap((s) => Array.from({ length: s.count }, () => s.id));
const caps = { short_trick: 180, detailed: 450, exam_trap: 220 };
const devanagari = /[\u0900-\u097F]/;
// An Arabic/Urdu look-alike inside a Hindi word (they render almost the same) is a typo, not a translation.
const foreignScript = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const hasHindi = (v) => typeof v === 'string' && devanagari.test(v);
const digits = (s) => (String(s || '').match(/\d+(?:\.\d+)?/g) || []).sort().join(',');
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((w) => w.length > 2);
// Five questions on one passage share the passage verbatim; compare only the question part of such a stem.
const dupStem = (q) => {
  let text = String(q?.question?.en || '');
  if (/^read the passage/i.test(text)) {
    const cut = text.lastIndexOf('Question:');
    text = cut === -1 ? text : text.slice(cut + 9);
  }
  // A shared instruction ("Select the most appropriate ...") is boilerplate; the content follows the blank line.
  const parts = text.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  const body = parts.length ? parts[parts.length - 1] : text;
  return body;
};

// A recreated paper drops figure-only and broken items, so it may land short of 120; the floor is 95.
const sourcedPaper = product.sourced && product.kind === 'paper' && !sectionOnly;
// A whole paper has the 95 floor; a single section of it may lose up to a quarter of its items.
const sourcedSection = product.sourced && product.kind === 'paper' && !!sectionOnly;
const sectionFloor = sourcedSection ? Math.ceil(sectionCap * 0.75) : sectionCap;
const floor = sourcedPaper ? 95 : sectionFloor;
if (sourcedPaper || sourcedSection
  ? questions.length < floor || questions.length > sectionCap
  : questions.length !== expectedTotal) {
  add('file', `${questions.length} questions, the product needs ${sourcedPaper ? `${floor}..${expectedTotal}` : sourcedSection ? `${floor}..${sectionCap}` : expectedTotal}`);
}
if (lostMap.size) {
  const lostText = [...lostMap].map(([id, n]) => `${id ?? sectionOnly?.id}: ${n}`).join(', ');
  warnings.push(`the copy does not carry ${lostText} item(s); the floor is measured on what it offers — list every dropped item id in the plan so the loss is auditable.`);
}
if (product.chapter && !registry.get(sectionById(product.sections[0].id).app)?.has(product.chapter)) add('product', `chapter ${product.chapter} is not a registry chapter of ${sectionById(product.sections[0].id).app}`);

// Where does the product's own label allow a PYQ claim?
const tagOf = (q) => String(q.pyq_tag || '');
const sourceIds = new Set(EVIDENCE.sources.map((s) => s.id));

const seenIds = new Set();
let lastSection = -1;
questions.forEach((q, i) => {
  const where = `Q${i + 1}`;
  const sectionId = sourcedPaper ? sectionByApp(q.subject)?.id : plan[i];
  if (!sectionId) return add(where, `subject "${q.subject}" is not a section of this paper`);
  if (!product.sections.some((s) => s.id === sectionId)) add(where, `section ${sectionId} is not part of this product`);
  const section = sectionById(sectionId);
  const sectionPos = order.indexOf(sectionId);
  if (sectionPos < lastSection) add(where, `section order broken: ${section.app} after a later section`);
  lastSection = Math.max(lastSection, sectionPos);

  const wantId = `${product.slug}-q${String(idOffset + i + 1).padStart(3, '0')}`;
  if (q.id !== wantId) add(where, `id "${q.id}" should be "${wantId}"`);
  if (seenIds.has(q.id)) add(where, 'duplicate id');
  seenIds.add(q.id);
  if (q.subject !== section.app) add(where, `subject "${q.subject}" should be "${section.app}"`);
  if (!registry.get(section.app)?.has(q.chapter)) add(where, `chapter "${q.chapter}" is not a ${section.app} registry chapter`);
  if (product.chapter && q.chapter !== product.chapter) add(where, `chapter must be ${product.chapter} in this bank`);

  const d = q.difficulty;
  if (!['Easy', 'Moderate', 'Hard'].includes(d)) add(where, `difficulty "${d}"`);
  const gkEn = String(q.question?.en || '');
  if (sectionId === 'gk' && !/\b(1[89]|20)\d{2}\b/.test(gkEn) && /\b(current|latest|present|now|recent|today)\b/i.test(gkEn)) {
    warnings.push(`${where}: time-bound claim without a year; put the date in the stem or make it a static fact`);
  }

  // pyq_tag honesty
  const tag = tagOf(q);
  if (!tag) add(where, 'pyq_tag missing');
  if (product.sourced) {
    if (tag !== product.pyq_tag) add(where, `pyq_tag must be exactly "${product.pyq_tag}", got "${tag}"`);
    if (!sourceIds.has(q.source)) add(where, `source "${q.source}" is not a source id in evidence.json`);
    if (product.source_id && q.source !== product.source_id) add(where, `source must be this paper's copy: ${product.source_id}`);
  } else if (!/^(Pattern |Practice)/.test(tag)) {
    add(where, `pattern product may only tag "Pattern ..." or "Practice ...", got "${tag}"`);
  }

  // question and options
  const qEn = q.question?.en;
  const qHi = q.question?.hi;
  if (!qEn || !qHi) add(where, 'question.en/question.hi missing');
  if (sectionId === 'english' && qHi !== qEn) add(where, 'English section: question.hi must equal question.en');
  if (sectionId !== 'english' && !hasHindi(qHi)) add(where, 'question.hi has no Devanagari');
  if (sectionId !== 'english' && digits(qEn) !== digits(qHi)) add(where, 'numbers differ between question.en and question.hi');
  const oEn = q.options?.en;
  const oHi = q.options?.hi;
  if (!Array.isArray(oEn) || oEn.length !== 4) add(where, 'options.en must have 4 items');
  if (!Array.isArray(oHi) || oHi.length !== 4) add(where, 'options.hi must have 4 items');
  if (Array.isArray(oEn) && new Set(oEn.map((o) => String(o).trim().toLowerCase())).size !== 4) add(where, 'options.en has a duplicate');
  if (Array.isArray(oHi) && new Set(oHi.map((o) => String(o).trim())).size !== 4) add(where, 'options.hi has a duplicate');
  if (sectionId === 'english' && JSON.stringify(oEn) !== JSON.stringify(oHi)) add(where, 'English section: options.hi must equal options.en');
  // A letter-cluster or a number is language-neutral: such an option may stay identical. Wording must be Hindi.
  if (sectionId !== 'english' && (oHi || []).some((o, k) => !hasHindi(o) && o !== (oEn || [])[k])) {
    add(where, 'an option.hi has no Devanagari and differs from option.en');
  }
  const hiFields = [qHi, ...(Array.isArray(oHi) ? oHi : []),
    ...['short_trick', 'detailed', 'exam_trap'].map((k) => q.solution?.[k]?.hi)];
  if (hiFields.some((v) => typeof v === 'string' && foreignScript.test(v))) {
    add(where, 'a Hindi field carries Arabic/Urdu-script characters; write that word in Devanagari');
  }
  // figure: one self-drawn SVG picture under the stem, nothing copied, nothing external
  const img = q.image_url;
  const figureStem = /(mirror image|paper folding|given figure|figure series|shown below|diagram given|given diagram)/i.test(qEn || '');
  if (img !== undefined && img !== null && img !== '') {
    if (product.sourced) add(where, 'a recreated paper may not carry an image: the copy shows figures as placeholders, so the original cannot be redrawn');
    if (typeof img !== 'string' || !/^data:image\/svg\+xml[;,]/i.test(img)) add(where, 'image_url must be a self-drawn data:image/svg+xml picture (no external links)');
    else {
      if (img.length > 20000) add(where, `image_url is ${img.length} chars; keep a figure under 20000`);
      if (!/<svg[^>]*viewBox=/i.test(img)) add(where, 'SVG has no viewBox');
      if (/<script|onload=|onerror=|<foreignObject|xlink:href="http/i.test(img)) add(where, 'SVG carries script, an event handler or an external reference');
    }
    if (!product.figures) warnings.push(`${where}: figure on a text product; only the figure set expects image_url`);
  } else if (figureStem) {
    add(where, 'stem mentions a figure but there is no image_url; draw the figure or drop the item');
  }

  const ci = q.correct_index;
  if (!Number.isInteger(ci) || ci < 0 || ci > 3) add(where, 'correct_index must be 0..3');
  if (Array.isArray(oEn) && Number.isInteger(ci) && ci >= 0 && ci < 4) {
    const right = String(oEn[ci] || '').length;
    const longestOther = Math.max(...oEn.filter((_, k) => k !== ci).map((o) => String(o).length));
    // Longest-option guessing is our own anti-cheat rule; a real paper's wording cannot be shortened, so it warns there.
    if (right > 1.25 * longestOther) {
      if (product.sourced) warnings.push(`${where}: the right option is much longer than the others (paper text, kept as printed)`);
      else add(where, 'the right option is much longer than the others');
    }
  }

  // solutions
  for (const [key, max] of Object.entries(caps)) {
    const block = q.solution?.[key];
    if (!block?.en || !block?.hi) {
      add(where, `solution.${key}.en/.hi missing`);
      continue;
    }
    for (const lang of ['en', 'hi']) {
      const len = block[lang].length;
      if (len < 1 || len > max) add(where, `solution.${key}.${lang} is ${len} chars (max ${max})`);
    }
    if (!hasHindi(block.hi)) add(where, `solution.${key}.hi has no Devanagari`);
    if (digits(block.en) !== digits(block.hi)) add(where, `solution.${key}: numbers differ between en and hi`);
  }
  if (Number.isInteger(ci)) {
    const letter = 'ABCD'[ci];
    const trickEn = String(q.solution?.short_trick?.en || '');
    const trickHi = String(q.solution?.short_trick?.hi || '');
    if (!new RegExp(`(^|[^A-Za-z])${letter}\\.?$`).test(trickEn.trim())) add(where, `short_trick.en must end with the answer letter ${letter}`);
    if (!new RegExp(`(^|[^A-Za-z])${letter}(।|\\.)?$`).test(trickHi.trim())) add(where, `short_trick.hi must end with the answer letter ${letter}`);
  }

  // banned wording
  const whole = JSON.stringify(q);
  if (/all of the above|none of the above/i.test(whole)) add(where, '"all/none of the above" is banned');
  // A printed symbol series legitimately contains $ between its (LEFT) and (RIGHT) markers.
  const printedSymbolSeries = sectionId === 'reasoning' && /\(LEFT\)[\s\S]*\(RIGHT\)/i.test(qEn || '');
  if (!['physics', 'maths'].includes(sectionId) && whole.includes('$') && !printedSymbolSeries) add(where, '$ maths delimiters are only for Physics and Maths');
  if (/will (definitely|certainly) (come|appear)|guaranteed|sure-shot/i.test(whole)) add(where, 'no promise that a question will come');
});

// set-level rules
const letterReport = product.sections.map((s) => {
  const seq = questions.filter((_, i) => plan[i] === s.id).map((q) => 'ABCD'[q.correct_index]).join('');
  const counts = ['A', 'B', 'C', 'D'].map((l) => seq.split('').filter((x) => x === l).length);
  const spread = Math.max(...counts) - Math.min(...counts);
  const triple = /(.)\1\1/.test(seq) ? `, three-in-a-row at ${seq.search(/(.)\1\1/) + 1}` : '';
  if (triple) add(`${s.app} letters`, `${seq}${triple}`);
  if (spread > Math.max(4, Math.ceil(seq.length * 0.08))) add(`${s.app} letters`, `spread ${spread} (${counts.join('/')})`);
  return `${sectionById(s.id).app} ${seq}`;
});

const diff = { Easy: 0, Moderate: 0, Hard: 0 };
questions.forEach((q) => { if (diff[q.difficulty] !== undefined) diff[q.difficulty] += 1; });
const share = (n) => n / Math.max(1, questions.length);
if (share(diff.Easy) < 0.35 || share(diff.Easy) > 0.5) add('difficulty', `Easy is ${Math.round(share(diff.Easy) * 100)}% (need 35-50%)`);
if (share(diff.Hard) > 0.2) add('difficulty', `Hard is ${Math.round(share(diff.Hard) * 100)}% (max 20%)`);

const excepts = questions.filter((q) => /\b(NOT|EXCEPT)\b/.test(`${q.question?.en} ${q.question?.hi}`)).length;
if (excepts > Math.max(2, Math.round(questions.length * 0.03))) warnings.push(`${excepts} NOT/EXCEPT items`);
const noneOfThese = questions.filter((q) => /none of these|इनमें से कोई नहीं/i.test(JSON.stringify(q.options))).length;
if (noneOfThese > 1) add('options', `"None of these" appears ${noneOfThese} times (max 1)`);

// duplicate / near-duplicate stems inside this product (reported compactly, capped)
const dupes = [];
const sim = (a, b) => {
  if (!a.size || !b.size) return 0;
  const inter = [...a].filter((w) => b.has(w)).length;
  return inter / new Set([...a, ...b]).size;
};
const keys = questions.map((q) => new Set(norm(dupStem(q))));
const optKeys = questions.map((q) => new Set(norm((q.options?.en || []).map(String).join(' '))));
for (let i = 0; i < keys.length; i += 1) {
  for (let j = i + 1; j < keys.length; j += 1) {
    const bodyJac = sim(keys[i], keys[j]);
    if (bodyJac < 0.6) continue;
    // Two items that share a printed instruction but carry wholly different options are not duplicates.
    const optJac = sim(optKeys[i], optKeys[j]);
    if (optJac < 0.3) continue;
    dupes.push(`Q${i + 1}~Q${j + 1} ${Math.min(bodyJac, optJac).toFixed(2)}`);
  }
}
// A recreated paper keeps the paper's section order and near the paper's section sizes; every shortfall is a printed drop.
if (sourcedPaper) {
  const planned = new Map(product.sections.map((s) => [s.id, s.count]));
  const got = new Map();
  for (const q of questions) got.set(sectionByApp(q.subject)?.id, (got.get(sectionByApp(q.subject)?.id) || 0) + 1);
  for (const [id, n] of planned) {
    const actual = got.get(id) || 0;
    const cap = n - lostFor(id);
    if (actual > n) add('sections', `${sectionById(id).app}: ${actual} items, the paper has ${n}`);
    if (actual < Math.ceil(cap * 0.75)) add('sections', `${sectionById(id).app}: only ${actual} of ${cap}${lostFor(id) ? ` (${lostFor(id)} lost in the copy)` : ''}; more than a quarter of what the copy offers cannot be dropped`);
  }
  if (questions.length < expectedTotal) {
    warnings.push(`${expectedTotal - questions.length} of ${expectedTotal} items dropped (figure-only or broken) — list the dropped question ids in the handover notes so the count is auditable.`);
  }
}

if (dupes.length) {
  problems.push(`${dupes.length} near-duplicate stem pair(s): ${dupes.slice(0, 12).join(', ')}${dupes.length > 12 ? ' ...' : ''}`);
}

// slot map sanity for pattern papers: the product's own chapters must cover every planned slot chapter
if (!product.sourced) {
  try {
    const slots = productSlots(product);
    const wanted = new Map();
    for (const s of slots) wanted.set(s.chapter, (wanted.get(s.chapter) || 0) + 1);
    const got = new Map();
    questions.forEach((q, i) => {
      if (plan[i] && q.chapter) got.set(q.chapter, (got.get(q.chapter) || 0) + 1);
    });
    for (const [chapter, n] of wanted) {
      const actual = got.get(chapter) || 0;
      if (actual !== n) warnings.push(`slot map: ${chapter} planned ${n}, written ${actual}`);
    }
    const extra = [...got.keys()].filter((c) => !wanted.has(c));
    if (extra.length) warnings.push(`slot map: chapters outside the plan: ${extra.join(', ')}`);
  } catch (err) {
    add('slots', err.message);
  }
}

const canonical = JSON.stringify(questions);
const md5 = crypto.createHash('md5').update(canonical).digest('hex');
// Same recipe as content-engine/aatc/sql/verify.sql: per question md5 of chr(1)-joined fields, then md5 of the lines.
const sep1 = '\u0001';
const sep2 = '\u0002';
const fingerprint = (q) => crypto.createHash('md5').update([
  q.id, q.pyq_tag, q.source ?? '', q.subject, q.chapter, q.difficulty, String(q.correct_index),
  q.question?.en ?? '', q.question?.hi ?? '',
  (q.options?.en || []).join(sep2), (q.options?.hi || []).join(sep2),
  q.solution?.short_trick?.en ?? '', q.solution?.short_trick?.hi ?? '',
  q.solution?.detailed?.en ?? '', q.solution?.detailed?.hi ?? '',
  q.solution?.exam_trap?.en ?? '', q.solution?.exam_trap?.hi ?? '',
  q.image_url ?? '',
].join(sep1)).digest('hex');
const digest = crypto.createHash('md5').update(questions.map(fingerprint).join('\n')).digest('hex');
console.log(`product: ${product.slug} (${product.content_type}, ${expectedTotal} Q${sectionOnly ? ` — section ${sectionOnly.id} of ${fullTotal}` : ''}, ${product.minutes} min, +1/0)`);
console.log(`label:   ${product.label}`);
console.log(`paper:   ${paperCount} shifts of evidence, chapters per slot taken from content-engine/aatc/evidence.json`);
console.log(`questions: ${questions.length}`);
console.log(letterReport.join('\n'));
console.log(`difficulty: Easy ${diff.Easy} / Moderate ${diff.Moderate} / Hard ${diff.Hard}`);
warnings.forEach((w) => console.log(`WARN ${w}`));
console.log(`PROBLEMS: ${problems.length ? `\n- ${problems.join('\n- ')}` : 'none'}`);
console.log(`md5: ${md5}`);
console.log(`digest: ${digest}   (must equal the digest from aatc/sql/verify.sql)`);
process.exit(problems.length ? 1 : 0);
