// AAI JE (ATC) chapter-mock registry. Read-only: products, order, letters.
// 80 questions per chapter = 4 sets x 20. Two sets are written per batch.
// Mocks are NOT PYQs: every item is new, pattern-based, and carries a "Mock — ..." tag.
// This module never writes to the database or to the repo.
import fs from 'node:fs';
import { EXAM_CHAPTER_REGISTRY } from '../../src/core/syllabi.js';
import { titleCase } from './lib.mjs';

export const MOCK_TRENDS = JSON.parse(fs.readFileSync(new URL('./mock-trends.json', import.meta.url), 'utf8'));

// Writing order: Part B technical first (Physics, Maths), then Part A in exam order.
export const MOCK_SUBJECT_ORDER = ['Physics', 'Maths', 'English', 'Reasoning', 'Quant', 'GK'];
export const SECTION_BY_APP = { Physics: 'physics', Maths: 'maths', English: 'english', Reasoning: 'reasoning', Quant: 'quant', GK: 'gk' };
export const TIER_ORDER = ['A', 'B', 'C', 'S'];
export const SETS_PER_CHAPTER = 4;
export const QUESTIONS_PER_SET = 20;

const registry = EXAM_CHAPTER_REGISTRY['aai-je-atc'];

/** Every mock set product, in writing order. 94 chapters x 4 sets = 376 products, 20 Q each. */
export function mockProducts() {
  const out = [];
  for (const subject of MOCK_SUBJECT_ORDER) {
    const entry = registry.subjects.find((s) => s.name === subject);
    if (!entry) throw new Error(`no registry subject ${subject}`);
    const sectionId = SECTION_BY_APP[subject];
    const trends = MOCK_TRENDS.subjects[subject].chapters;
    const chapters = entry.chapters
      .map((c) => {
        const t = trends[c.slug] || { tier: 'S', total3yr: 0, y2022: 0, y2023: 0, y2025: 0 };
        return { slug: c.slug, name: c.name, cls: c.cls, focus: c.focus, tier: t.tier, total3yr: t.total3yr, y2022: t.y2022, y2023: t.y2023, y2025: t.y2025 };
      })
      .sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) || b.total3yr - a.total3yr || a.slug.localeCompare(b.slug));
    for (const ch of chapters) {
      for (let set = 1; set <= SETS_PER_CHAPTER; set += 1) {
        out.push({
          slug: `aai-je-atc-mock-${ch.slug}-s${set}`,
          title: `AAI ATC ${subject} — ${titleCase(ch.slug)} Mock Set ${set} of ${SETS_PER_CHAPTER}`,
          kind: 'mock',
          sourced: false,
          content_type: 'block',
          category: 'Mock',
          minutes: 20,
          sections: [{ id: sectionId, count: QUESTIONS_PER_SET }],
          chapter: ch.slug,
          subject: subject,
          tier: ch.tier,
          set: set,
          label: `Mock ${subject} ${titleCase(ch.slug)} set ${set} (not a PYQ)`,
          pyq_tag: `Mock — ${subject} ${titleCase(ch.slug)} set ${set}`,
          figures: false,
          concept: ch.focus,
          trend: { tier: ch.tier, total3yr: ch.total3yr, y2022: ch.y2022, y2023: ch.y2023, y2025: ch.y2025 },
        });
      }
    }
  }
  return out;
}

/** The next batch: the next unwritten set plus the following set of the same chapter (2 sets = 40 Q). */
export function nextMockBatch(status) {
  const all = mockProducts();
  const first = all.find((p) => status.get(p.slug) === '-');
  if (!first) return null;
  const batch = [first];
  const sameChapter = all.find((p) => p.chapter === first.chapter && p.set === first.set + 1 && status.get(p.slug) === '-');
  if (sameChapter) batch.push(sameChapter);
  return batch;
}

/** Deterministic, balanced answer letters for one mock set (same recipe as lib.letters). */
export function mockLetters(slug, n) {
  const lettersPool = [];
  const base = Math.floor(n / 4);
  const extra = n % 4;
  for (let i = 0; i < 4; i += 1) for (let k = 0; k < base + (i < extra ? 1 : 0); k += 1) lettersPool.push('ABCD'[i]);
  let seed = [...slug].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 11);
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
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

/** Per-chapter progress from a status map: sets done of 4. */
export function chapterProgress(status) {
  const all = mockProducts();
  const map = new Map();
  for (const p of all) {
    const row = map.get(p.chapter) || { subject: p.subject, chapter: p.chapter, tier: p.tier, done: 0, sets: [] };
    row.done += status.get(p.slug) === '-' ? 0 : 1;
    row.sets.push({ set: p.set, slug: p.slug, status: status.get(p.slug) });
    map.set(p.chapter, row);
  }
  return [...map.values()];
}
