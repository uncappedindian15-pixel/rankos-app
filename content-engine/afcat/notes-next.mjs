// AFCAT chapter-wise notes CLI orchestrator. Writes ONLY docs/AFCAT-PROGRESS.md. Never touches ICG files.
//
// Usage:
//   node content-engine/afcat/notes-next.mjs                 -> full prompt for next 2 pending chapters (Tier A->B->C->S)
//   node content-engine/afcat/notes-next.mjs <1|2|3|4>       -> next N pending chapters
//   node content-engine/afcat/notes-next.mjs <chapter-slug>  -> full prompt for one specific chapter
//   node content-engine/afcat/notes-next.mjs --status        -> progress by Tier and Subject
//   node content-engine/afcat/notes-next.mjs --validate-plan -> verify notes-plan.json against registry/blueprint/tracker/evidence
//   node content-engine/afcat/notes-next.mjs --mark <slug> <-|draft|live> [answered/total]
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const read = (p) => fs.readFileSync(root + p, 'utf8');
const TRACKER = 'docs/AFCAT-PROGRESS.md';
const PLAN_PATH = 'content-engine/afcat/notes-plan.json';
const EVIDENCE_PATH = 'content-engine/afcat/evidence.json';
const SUBJECT_FILES = {
  'General Awareness': 'general-awareness',
  'Verbal Ability in English': 'english',
  'Numerical Ability & Reasoning': 'numerical-reasoning',
  'Military Aptitude Test': 'military-aptitude',
};
const parseRows = (text) => text.split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
const numbered = (text) => parseRows(text).filter((r) => /^\d+$/.test(r[0]));

const progress = read(TRACKER);
const plan = JSON.parse(read(PLAN_PATH));
const trackerMap = new Map();
let currentSubject = '';
for (const line of progress.split('\n')) {
  if (line.startsWith('## ')) currentSubject = line.slice(3).trim();
  const [n, name, slug, ...cols] = parseRows(line)[0] || [];
  if (/^\d+$/.test(n) && cols.length === 6) {
    trackerMap.set(slug, { n: Number(n), name, slug, subject: currentSubject, cols, notes: cols[4] });
  }
}

const args = process.argv.slice(2);

if (args[0] === '--validate-plan') {
  const errs = [];
  const bpRows = numbered(read('docs/AFCAT-BLUEPRINT.md'));
  const evPapers = JSON.parse(read(EVIDENCE_PATH)).papers;
  if (trackerMap.size !== 58) errs.push(`tracker has ${trackerMap.size} chapters, expected 58`);
  if (plan.chapters.length !== 58) errs.push(`notes-plan.json has ${plan.chapters.length} chapters, expected 58`);
  const planSlugs = new Set(plan.chapters.map((c) => c.slug));
  if (planSlugs.size !== 58) errs.push('duplicate slugs in notes-plan.json');
  const bpOrder = bpRows.map((r) => r[2]);
  if (JSON.stringify(plan.chapters.map((c) => c.slug)) !== JSON.stringify(bpOrder)) {
    errs.push('notes-plan.json chapter order does not match AFCAT-BLUEPRINT.md');
  }
  for (const c of plan.chapters) {
    const tr = trackerMap.get(c.slug);
    if (!tr) { errs.push(`missing in tracker: ${c.slug}`); continue; }
    if (c.n !== tr.n || c.name !== tr.name || c.subject !== tr.subject) errs.push(`mismatch vs tracker for ${c.slug}`);
    if (c.is_free !== (c.n <= 5)) errs.push(`is_free mismatch for ${c.slug} (n=${c.n})`);
    if (!['official', 'afcat', 'syllabus'].includes(c.evidence_default)) errs.push(`bad evidence_default for ${c.slug}`);
    const offHits = evPapers.filter((p) => p.source === 'official').reduce((s, p) => s + (p.chapters[c.slug] || []).length, 0);
    const y26Hits = evPapers.filter((p) => p.source === 'response-sheet-copy').reduce((s, p) => s + (p.chapters[c.slug] || []).length, 0);
    const expectedEv = offHits > 0 ? 'official' : (y26Hits > 0 ? 'afcat' : 'syllabus');
    if (c.evidence_default !== expectedEv) errs.push(`evidence mismatch for ${c.slug}: got ${c.evidence_default}, expected ${expectedEv}`);
    if (!Array.isArray(c.must_cover) || c.must_cover.length < 4) errs.push(`${c.slug} has fewer than 4 must_cover codes`);
    const codes = new Set(c.must_cover.map((m) => m.code));
    if (codes.size !== c.must_cover.length) errs.push(`${c.slug} has duplicate must_cover codes`);
  }
  if (errs.length) {
    console.error(`PLAN INVALID:\n- ${errs.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`notes-plan.json OK: 58/58 chapters aligned with AFCAT-BLUEPRINT.md, AFCAT-PROGRESS.md, and evidence.json`);
  process.exit(0);
}

if (args[0] === '--mark') {
  const [, slug, status, openBook = ''] = args;
  const tr = trackerMap.get(slug);
  if (!tr || !['-', 'draft', 'live'].includes(status)) {
    throw new Error('usage: notes-next.mjs --mark <slug> <-|draft|live> [answered/total]');
  }
  const updated = [...tr.cols];
  updated[4] = status;
  const nextText = progress.split('\n').map((line) =>
    line.startsWith(`| ${tr.n} | `) ? `| ${[tr.n, tr.name, tr.slug, ...updated].join(' | ')} |` : line
  ).join('\n');
  fs.writeFileSync(root + TRACKER, nextText);
  console.log(`afcat notes ${slug} -> ${status}${openBook ? ` (open-book ${openBook})` : ''}`);
  process.exit(0);
}

const enriched = plan.chapters.map((c) => ({ ...c, status: trackerMap.get(c.slug)?.notes || '-' }));

if (args[0] === '--status') {
  const line = (label, list) => {
    const cnt = (s) => list.filter((x) => x.status === s).length;
    console.log(`${label.padEnd(32)} live ${String(cnt('live')).padStart(2)} · draft ${String(cnt('draft')).padStart(2)} · pending ${String(cnt('-')).padStart(2)} / ${list.length}`);
  };
  console.log('AFCAT Chapter-Wise Notes Status');
  console.log('-------------------------------------------------------------------');
  for (const t of ['A', 'B', 'C', 'S']) line(`Tier ${t}`, enriched.filter((c) => c.tier === t));
  console.log('-------------------------------------------------------------------');
  for (const s of Object.keys(SUBJECT_FILES)) line(s, enriched.filter((c) => c.subject === s));
  console.log('-------------------------------------------------------------------');
  line('TOTAL', enriched);
  const next = enriched.find((c) => c.status === '-');
  console.log(next ? `next: ${next.slug} (Tier ${next.tier}, #${next.n}, ${next.is_free ? 'FREE' : 'PAID'})` : 'ALL 58 NOTES DONE');
  process.exit(0);
}

let batch = [];
if (args[0] && trackerMap.has(args[0])) {
  batch = enriched.filter((c) => c.slug === args[0]);
} else if (!args[0] || /^[1-4]$/.test(args[0])) {
  const count = Number(args[0] || 2);
  batch = enriched.filter((c) => c.status === '-').slice(0, count);
} else {
  throw new Error('usage: notes-next.mjs [1|2|3|4|<chapter-slug>|--status|--validate-plan|--mark <slug> <-|draft|live> [open-book]]');
}

if (!batch.length) {
  console.log('All 58 AFCAT chapter notes are drafted or live.');
  process.exit(0);
}

console.log(`AFCAT Notes Batch (${batch.length} chapter${batch.length > 1 ? 's' : ''}) — follow content-engine/afcat/notes.md strictly.\n`);
console.log('Charter: content-engine/afcat/notes.md | Verifier: node content-engine/afcat/check-note.mjs <slug>.json --bank <slug>.bank.json --sql\n');

for (const c of batch) {
  const codeLine = c.must_cover.map((m) => `${m.code}=${m.topic}`).join('; ');
  const codesOnly = c.must_cover.map((m) => m.code).join(',');
  console.log(`## TASK: ${c.name} (#${c.n})
slug: afcat-${c.slug}-notes
chapter_slug: ${c.slug}
subject: ${c.subject}
chapter and title: ${c.name}
tier: ${c.tier} (score ${c.score}, blueprint order #${c.order})
access: is_free = ${c.is_free} (${c.is_free ? 'FREE starter chapter #1-#5' : 'RankVolt Pass'}), is_published = false
evidence default: ${c.evidence_default} (2026: ${c.evidence_counts.y2026} | model: ${c.evidence_counts.model} | memory: ${c.evidence_counts.memory})
pattern: ${c.pattern}
requirements: sections ${c.min_sections}-${c.max_sections} | quick_check ${c.min_quick_check}-${c.max_quick_check} | min_examples ${c.min_examples} | min_tables ${c.min_tables} | requires_diagram ${c.requires_diagram} | dated_facts ${c.dated_facts} | english_kept ${c.english_kept}
codes: ${codesOnly}
must_cover: ${codeLine}
subject prompt: content-engine/afcat/subjects/${SUBJECT_FILES[c.subject]}.md
steps:
  1. Run content-engine/afcat/sql/notes-questions.sql for '${c.slug}' (save output to /tmp/afcat/notes/${c.slug}.bank.json — outside repo!)
  2. Write /tmp/afcat/notes/${c.slug}.json (outside repo!)
  3. node content-engine/afcat/check-note.mjs /tmp/afcat/notes/${c.slug}.json --bank /tmp/afcat/notes/${c.slug}.bank.json --sql
  4. Run emitted /tmp/afcat/notes/${c.slug}.insert.sql on Supabase -> verify md5 matches -> run sql/verify-notes.sql
  5. node content-engine/afcat/notes-next.mjs --mark ${c.slug} draft <answered/total>
`);
}
