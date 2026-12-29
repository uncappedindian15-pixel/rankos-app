// Shared maths for the AAI JE (ATC) pipeline: evidence in, weights/slots/products out.
// Read-only. Nothing here writes to the database or to the repo.
import fs from 'node:fs';

export const EVIDENCE = JSON.parse(fs.readFileSync(new URL('./evidence.json', import.meta.url), 'utf8'));
export const SECTIONS = EVIDENCE.sections;
export const TIER_MIN = { A: 25, B: 10, C: 3 };
export const TIER_ORDER = ['A', 'B', 'C', 'S'];

export const sectionById = (id) => SECTIONS.find((s) => s.id === id);
export const sectionByApp = (app) => SECTIONS.find((s) => s.app === app);
export const paperCount = EVIDENCE.papers.length;
export const totalQuestions = SECTIONS.reduce((sum, s) => sum + s.count, 0);

/** Large-remainder allocation of `slots` over weighted chapters. Deterministic. */
export function allocate(weights, slots) {
  const total = weights.reduce((sum, w) => sum + w.count, 0);
  if (!slots || !total) return weights.map((w) => ({ ...w, quota: 0, slots: 0 }));
  const rows = weights.map((w) => {
    const quota = (w.count / total) * slots;
    return { ...w, quota, base: Math.floor(quota), rest: quota - Math.floor(quota) };
  });
  let left = slots - rows.reduce((sum, r) => sum + r.base, 0);
  const order = [...rows].sort((a, b) => b.rest - a.rest || b.count - a.count || a.slug.localeCompare(b.slug));
  for (const row of order) {
    if (left <= 0) break;
    row.base += 1;
    left -= 1;
  }
  return rows.map((r) => ({ ...r, slots: r.base }));
}

/** Chapter rows for one section: corpus count, per-paper average, tier, slots. */
export function chapterRows(sectionId) {
  const section = sectionById(sectionId);
  if (!section) throw new Error(`unknown section ${sectionId}`);
  const byChapter = new Map();
  for (const topic of EVIDENCE.topics[sectionId]) {
    if (!topic.chapter) continue;
    const row = byChapter.get(topic.chapter) || { slug: topic.chapter, count: 0, topics: [] };
    row.count += topic.count;
    row.topics.push(topic.topic);
    byChapter.set(topic.chapter, row);
  }
  const rows = [...byChapter.values()].map((r) => ({
    ...r,
    section: sectionId,
    app: section.app,
    perPaper: Number((r.count / paperCount).toFixed(2)),
  }));
  const slots = allocate(rows, section.count);
  return slots
    .map((r) => ({ ...r, tier: tierOf(r.count, overrideFor(r.slug)) }))
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}

export function overrideFor(slug) {
  return EVIDENCE.overrides.find((o) => o.chapter === slug) || null;
}

export function tierOf(count, override) {
  if (override?.tier) return override.tier;
  if (count >= TIER_MIN.A) return 'A';
  if (count >= TIER_MIN.B) return 'B';
  if (count >= TIER_MIN.C) return 'C';
  return 'S';
}

export function unmapped(sectionId) {
  return EVIDENCE.topics[sectionId].filter((t) => !t.chapter).map((t) => ({ topic: t.topic, count: t.count }));
}

export function sectionTotals(sectionId) {
  const topics = EVIDENCE.topics[sectionId];
  const mapped = topics.filter((t) => t.chapter).reduce((sum, t) => sum + t.count, 0);
  const loose = topics.filter((t) => !t.chapter).reduce((sum, t) => sum + t.count, 0);
  return { mapped, loose, total: mapped + loose };
}

export function allChapterRows() {
  return SECTIONS.flatMap((s) => chapterRows(s.id));
}

/** Every question the app can ever ask this pipeline to write. Order = writing order. */
export function products() {
  const patternWaves = [
    { cycle: '2025', slug: 'aai-je-atc-pattern-2025', title: 'AAI ATC 2025 Pattern Paper', label: '2025 pattern (not a PYQ)' },
    { cycle: '2023-dec', slug: 'aai-je-atc-pattern-2023-dec', title: 'AAI ATC Dec 2023 Pattern Paper', label: 'Dec 2023 pattern (not a PYQ)' },
    { cycle: '2023-feb', slug: 'aai-je-atc-pattern-2023-feb', title: 'AAI ATC Feb 2023 Pattern Paper', label: 'Feb 2023 pattern (not a PYQ)' },
    { cycle: '2022', slug: 'aai-je-atc-pattern-2022', title: 'AAI ATC 2022 Pattern Paper', label: '2022 pattern (not a PYQ)' },
    { cycle: '2021', slug: 'aai-je-atc-pattern-2021', title: 'AAI ATC 2021 Pattern Paper', label: '2021 pattern (not a PYQ)' },
  ];
  // One recreated paper per shift, newest first: every shift has a readable PDF copy (see evidence.papers).
  const recreated = [...EVIDENCE.papers]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.shift - b.shift))
    .map((p) => ({
      slug: `aai-je-atc-pyq-${p.id}`,
      title: `AAI ATC ${p.label} (Recreated, Unofficial)`,
      label: `PYQ ${p.label} (recreated, unofficial)`,
      paper_id: p.id, source_id: p.provenance, readable: p.readable,
      source_url: p.source_url, caveats: p.caveats,
    }));
  // PYQ first (that is what the owner asked for), then pattern papers, then section sets, then banks.
  const papers = [
    ...recreated.map((p) => ({ ...p, kind: 'paper', sourced: true, content_type: 'pyq_full', minutes: 120, free: false, pyq_tag: p.label, sections: SECTIONS.map((s) => ({ id: s.id, count: s.count })) })),
    ...patternWaves.map((p) => ({ ...p, kind: 'paper', sourced: false, content_type: 'pyq_full', minutes: 120, free: false, pyq_tag: `Pattern ${p.cycle}`, sections: SECTIONS.map((s) => ({ id: s.id, count: s.count })) })),
  ];
  const sectionSets = [
    { slug: 'aai-je-atc-part-a-60', title: 'AAI ATC Part A — 60 Question PYQ Set', sections: [['english', 20], ['reasoning', 15], ['quant', 15], ['gk', 10]] },
    { slug: 'aai-je-atc-part-b-60', title: 'AAI ATC Part B — 60 Question PYQ Set', sections: [['physics', 30], ['maths', 30]] },
    { slug: 'aai-je-atc-english-20', title: 'AAI ATC English — 20 Question PYQ Set', sections: [['english', 20]] },
    { slug: 'aai-je-atc-reasoning-15', title: 'AAI ATC Reasoning — 15 Question PYQ Set', sections: [['reasoning', 15]] },
    { slug: 'aai-je-atc-quant-15', title: 'AAI ATC Numerical Ability — 15 Question PYQ Set', sections: [['quant', 15]] },
    { slug: 'aai-je-atc-gk-10', title: 'AAI ATC GK — 10 Question PYQ Set', sections: [['gk', 10]] },
    { slug: 'aai-je-atc-physics-30', title: 'AAI ATC Physics — 30 Question PYQ Set', sections: [['physics', 30]] },
    { slug: 'aai-je-atc-maths-30', title: 'AAI ATC Mathematics — 30 Question PYQ Set', sections: [['maths', 30]] },
    {
      slug: 'aai-je-atc-figure-reasoning-20',
      title: 'AAI ATC Figure Reasoning — 20 Question Set (own figures)',
      label: 'Pattern 2025 — figures drawn by us (not a PYQ)',
      sections: [['reasoning', 20]],
      figures: true,
    },
  ].map((p) => {
    const sections = p.sections.map(([id, count]) => ({ id, count }));
    return { ...p, kind: 'sectional', sourced: false, label: p.label || 'pattern-based until a source paper is read', pyq_tag: 'Pattern 2025', content_type: 'pyq_subject', minutes: sections.reduce((n, s) => n + s.count, 0), free: false, sections, figures: Boolean(p.figures) };
  });
  const banks = allChapterRows()
    .filter((r) => r.tier === 'A' || r.tier === 'B')
    .sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) || b.count - a.count || a.slug.localeCompare(b.slug))
    .map((r) => ({
      slug: `aai-je-atc-bank-${r.slug}`, title: `AAI ATC ${sectionById(r.section).app} — ${titleCase(r.slug)} Bank`,
      kind: 'bank', sourced: false, label: 'topic bank: sourced items where a paper is readable, else pattern', content_type: 'block', pyq_tag: `Practice — ${r.tier} tier bank`,
      minutes: 20, free: false, sections: [{ id: r.section, count: 20 }], chapter: r.slug, tier: r.tier,
    }));
  return [...papers, ...sectionSets, ...banks];
}

/** Interleave a chapter's slots so no chapter runs in one block: a real paper mixes sub-types. */
function interleave(rows) {
  const left = rows.map((r) => ({ ...r, left: r.slots })).filter((r) => r.left > 0);
  const out = [];
  let previous = null;
  while (left.some((r) => r.left > 0)) {
    const candidates = left.filter((r) => r.left > 0).sort((a, b) => b.left - a.left || b.count - a.count || a.slug.localeCompare(b.slug));
    const pick = candidates.find((r) => r.slug !== previous) || candidates[0];
    pick.left -= 1;
    previous = pick.slug;
    out.push(pick);
  }
  return out;
}

/** The slots of one product, in exam order, each with its chapter and tier. */
export function productSlots(product) {
  const out = [];
  let slotNo = 0;
  for (const s of product.sections) {
    const list = chapterRows(s.id);
    for (const row of interleave(allocate(list, s.count).sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug)))) {
      slotNo += 1;
      out.push({ slotNo, sectionId: s.id, app: sectionById(s.id).app, chapter: row.slug, tier: row.tier, count: row.count });
    }
  }
  const expected = product.sections.reduce((n, s) => n + s.count, 0);
  if (slotNo !== expected) throw new Error(`${product.slug}: ${slotNo} slots, expected ${expected}`);
  return out;
}

/** Deterministic, balanced answer letters with no three in a row. */
export function letters(seedText, n) {
  const lettersPool = [];
  const base = Math.floor(n / 4);
  const extra = n % 4;
  for (let i = 0; i < 4; i += 1) for (let k = 0; k < base + (i < extra ? 1 : 0); k += 1) lettersPool.push('ABCD'[i]);
  let seed = [...seedText].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 11);
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  let out = '';
  let guard = 0;
  do {
    const pool = [...lettersPool];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    out = pool.join('');
    guard += 1;
  } while (/(.)\1\1/.test(out) && guard < 200);
  if (/(.)\1\1/.test(out)) throw new Error('letter shuffle failed');
  return out;
}

export function titleCase(slug) {
  const small = new Set(['and', 'or', 'of', 'in', 'a', 'the', 'to']);
  return slug.split('-').map((w, i) => (small.has(w) && i > 0 ? w : w[0].toUpperCase() + w.slice(1))).join(' ');
}

export const DIFFICULTY = { Easy: [0.35, 0.5], Moderate: [0.35, 0.55], Hard: [0, 0.2] };
