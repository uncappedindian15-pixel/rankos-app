// AAI JE (ATC) trend engine. Read-only: prints what the 13-shift evidence says.
// node content-engine/aatc-trends.mjs                 -> every section, weighted, with slots and tiers
// node content-engine/aatc-trends.mjs physics        -> one section
// node content-engine/aatc-trends.mjs --md           -> the same as markdown tables (for docs/AAI-ATC-BLUEPRINT.md)
// node content-engine/aatc-trends.mjs --slots <slug> -> the 120 slots of one paper product
// node content-engine/aatc-trends.mjs --json         -> machine-readable, used by the tests
import {
  EVIDENCE, SECTIONS, TIER_ORDER, sectionById, chapterRows, unmapped, sectionTotals,
  paperCount, products, productSlots, letters, totalQuestions,
} from './aatc/lib.mjs';

const args = process.argv.slice(2);
const die = (msg) => { process.stderr.write(`${msg}\n`); process.exit(1); };

const rows = () => SECTIONS.flatMap((s) => chapterRows(s.id));
const pad = (v, n) => String(v).padEnd(n);
const padL = (v, n) => String(v).padStart(n);

function printSection(section) {
  const list = chapterRows(section.id);
  const { mapped, loose, total } = sectionTotals(section.id);
  console.log(`\n## ${section.part}-${section.id}: ${section.app} — ${section.count} of ${totalQuestions} questions, ${section.level}`);
  console.log(`${paperCount} shifts, ${total} tagged items (mapped ${mapped}, unattributed ${loose}). Slots = our design for one 120-Q paper.`);
  console.log(`${pad('chapter slug', 46)} ${padL('5yr', 4)} ${padL('/paper', 7)} ${padL('slots', 6)}  tier  source rows`);
  for (const r of list) console.log(`${pad(r.slug, 46)} ${padL(r.count, 4)} ${padL(r.perPaper, 7)} ${padL(r.slots, 6)}  ${r.tier.padEnd(4)}  ${r.topics.join(' + ')}`);
  for (const u of unmapped(section.id)) console.log(`${pad('[not attributable]', 46)} ${padL(u.count, 4)} ${padL('', 7)} ${padL('', 6)}  ${''.padEnd(4)}  ${u.topic}`);
  const check = list.reduce((sum, r) => sum + r.slots, 0);
  if (check !== section.count) throw new Error(`${section.id}: slots sum to ${check}, not ${section.count}`);
}

function printMarkdown() {
  console.log('# Generated from content-engine/aatc/evidence.json — do not edit by hand.');
  for (const section of SECTIONS) {
    const list = chapterRows(section.id);
    const { mapped, loose } = sectionTotals(section.id);
    console.log(`\n### ${section.app} (${section.count} questions, ${mapped} tagged items${loose ? `, ${loose} unattributed` : ''})\n`);
    console.log('| Chapter | slug | 5-yr Qs | per paper | slots | tier |');
    console.log('|---|---|---|---|---|---|');
    for (const r of list) console.log(`| ${r.slug.replace(/-/g, ' ')} | ${r.slug} | ${r.count} | ${r.perPaper} | ${r.slots} | ${r.tier} |`);
    const check = list.reduce((sum, r) => sum + r.slots, 0);
    if (check !== section.count) throw new Error(`${section.id}: slots sum to ${check}, not ${section.count}`);
  }
}

if (args[0] === '--json') {
  console.log(JSON.stringify({
    exam: EVIDENCE.exam, checked: EVIDENCE.checked, papers: paperCount, totalQuestions,
    sections: SECTIONS.map((s) => ({ id: s.id, app: s.app, count: s.count, ...sectionTotals(s.id), chapters: chapterRows(s.id) })),
    products: products().map((p) => ({ slug: p.slug, kind: p.kind, content_type: p.content_type, minutes: p.minutes, sections: p.sections, label: p.label })),
    signals: EVIDENCE.signals, gaps: EVIDENCE.gaps,
  }, null, 2));
  process.exit(0);
}

if (args[0] === '--slots') {
  const slug = args[1];
  const product = products().find((p) => p.slug === slug);
  if (!product) die(`unknown product ${slug}\nRun: node content-engine/aatc-next.mjs --status`);
  let printed = '';
  for (const slot of productSlots(product)) {
    if (slot.sectionId !== printed) {
      printed = slot.sectionId;
      const count = product.sections.find((s) => s.id === slot.sectionId).count;
      console.log(`\n## ${slot.app} — ${count} questions, answer letters ${letters(product.slug + slot.sectionId, count)}`);
    }
    console.log(`${padL(slot.slotNo, 3)}  ${slot.app.padEnd(9)}  ${slot.chapter}  (${slot.tier}, ${slot.count} in 5 years)`);
  }
  process.exit(0);
}

if (args[0] === '--md') { printMarkdown(); process.exit(0); }
if (args[0] && args[0].startsWith('--')) die('usage: aatc-trends.mjs [section] [--md|--json|--slots <slug>]');

const only = args[0];
if (only && !sectionById(only)) die(`unknown section ${only}; one of ${SECTIONS.map((s) => s.id).join(', ')}`);

console.log(`AAI JE (ATC) trend engine — evidence checked ${EVIDENCE.checked}`);
console.log(`Corpus: ${EVIDENCE.corpus.papers} shifts, ${EVIDENCE.corpus.window}, ${EVIDENCE.corpus.questions} questions. ${EVIDENCE.corpus.claim}`);
console.log(`Official paper: 120 Q / 120 marks / 120 min, +1 / 0. Part A 60 (20/15/15/10), Part B 60 (Physics + Maths).`);
if (only) printSection(sectionById(only));
else for (const section of SECTIONS) printSection(section);

const tiers = TIER_ORDER.map((t) => `${t}=${rows().filter((r) => r.tier === t).length}`).join(' ');
console.log(`\n## Tiers (${tiers})`);
console.log(`A ${EVIDENCE.tier_rules.A}\nB ${EVIDENCE.tier_rules.B}\nC ${EVIDENCE.tier_rules.C}\nS ${EVIDENCE.tier_rules.S}`);
for (const o of EVIDENCE.overrides) console.log(`override ${o.chapter} -> ${o.tier}: ${o.why}`);

console.log('\n## Recent-exam signals');
for (const s of EVIDENCE.signals) console.log(`- ${s.statement}\n  use: ${s.use}`);

console.log('\n## Known gaps (say these out loud, never hide them)');
for (const g of EVIDENCE.gaps) console.log(`- ${g}`);

const bankSets = products().filter((p) => p.kind === 'bank').length;
const papers = products().filter((p) => p.kind === 'paper').length;
const sectionals = products().filter((p) => p.kind === 'sectional').length;
const questions = products().reduce((n, p) => n + p.sections.reduce((m, s) => m + s.count, 0), 0);
console.log(`\n## Plan: ${papers} papers + ${sectionals} section sets + ${bankSets} chapter banks = ${questions} questions`);
console.log('Next: node content-engine/aatc-next.mjs   (status: --status)');
