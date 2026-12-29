# AAI JE (ATC) handoff

Read this first for any message that starts with `atc`. ICG has `docs/HANDOFF.md`; AFCAT has `docs/AFCAT-HANDOFF.md`.
Their rules do not apply here, and nothing here changes them.

## State on 2026-12-29 (built, nothing written yet)

- The ATC pipeline exists: `content-engine/aatc/` (evidence, exam, PYQ type, six subject prompts, SQL),
  `content-engine/aatc-next.mjs` (next product / status / tracker marks), `content-engine/aatc-trends.mjs` (the trend engine),
  `content-engine/check-pyq.mjs` (the gate), and `docs/AAI-ATC-{BLUEPRINT,PYQ-PLAN,PROGRESS}.md`.
- **No ATC row exists in Supabase yet**: `public.tests` has AFCAT and ICG content only
  (`select count(*) from public.tests where exam_id='aai-je-atc'` = 0 at build time). The first product to write is
  `aai-je-atc-pyq-2025-07-14-s1`.
- Plan for this phase: 13 recreated papers + 5 pattern papers + 9 section sets (one figure set) + 63 chapter banks
  = 90 products, 3,680 questions. Every shift 2021-2025 has a question-paper PDF copy we can read (5 opened and parsed on 2026-12-29:
  2021 S1, 2022 S1, 2023 Feb S1, 2023 Dec S1, 2025 S1). A recreated paper may land near 95-110 items because figure-only
  and broken items are dropped and counted — never replaced.
- The app already ships the ATC exam (`src/core/exams.js`), its 94-chapter syllabus (`src/core/syllabi.js`) and
  PYQ rendering (`pyq_full`, `pyq_subject`, `category='PYQ'`). This phase adds **no app code**.

## Commands

| You type | What runs |
|---|---|
| `atc status` | `sql/status.sql` on Supabase, then `node content-engine/aatc-next.mjs --status` |
| `atc next` | `node content-engine/aatc-next.mjs` — prints core.md, exam.md, types/pyq.md, the subject prompts and the TASK |
| one section | `node content-engine/check-pyq.mjs /tmp/aatc/<slug>.<section>.json <slug> --section <section>` — gate a 20-item slice of a 120-item recreated paper (ids stay global, insertion is one section at a time) |
| `atc <slug>` | one product by slug |
| `atc trends` | `node content-engine/aatc-trends.mjs` — weights, slots, tiers, signals, gaps |
| `atc publish` | list every draft row, publish only after the owner confirms the exact list |

## How work is written (short version)

1. `sql/status.sql` — database is the truth; an existing product is marked, never rewritten.
2. Read every ATC question already stored. Repeat nothing.
3. Follow the TASK block: slot map, ids, answer-letter string, label, section counts.
4. Payload in `/tmp/aatc/<slug>.json` (never in the repo). Solve blind, compute every number, fact-check GK, read the Hindi alone.
5. `node content-engine/check-pyq.mjs /tmp/aatc/<slug>.json <slug>` → PROBLEMS empty, md5 copied.
6. Fill a copy of `sql/insert.sql` outside the repo → run → `sql/verify.sql` until `problems` is null.
7. `node content-engine/aatc-next.mjs --mark <slug> draft`.
8. Commit tracker metadata only; push; PR from the current Arena branch. Reply in simple Hinglish with one sample and what was dropped.

## Owner rules (fixed, do not re-ask)

- AAI JE (ATC) only here; `exam_id = 'aai-je-atc'`. Never touch ICG or AFCAT rows, files or trackers.
- **PYQs first.** Papers → section sets → chapter banks. Mocks/notes/cards only when the owner says so.
- Quality order: correct → AAI-pattern → real level → learnable. One minute a question. No negative marking, so teach "attempt all".
- 4 options, one defensible answer, three short solution blocks (English + natural Hindi).
- The question and options are bilingual except English Language, which is English-only (`hi` = `en`).
- Public repo: **no question text, options, keys, payloads or secrets in Git**, not even in history.
- Never call a pattern item a PYQ. A sourced item needs a source readable on the day of writing.
- No cut-off or qualifying-mark claims; they are unverified.
- Publish only after the owner confirms the list. Every uploaded row is `is_published = false`.
- Work only on the current Arena branch; PR from it.

## Where the numbers come from

`content-engine/aatc/evidence.json` — 13 shifts (2021-2025), per-topic counts from one readable third-party tagging, with
confidence, overrides for Dec 2023 surprises and rising current affairs, and an explicit `gaps` list. The trend engine and the
tests both read that file; a table in a doc that drifts from it fails `npm test`.

## Read next

1. `content-engine/aatc/README.md` — the commands and the loop.
2. `docs/AAI-ATC-BLUEPRINT.md` — pattern, sources, weight tables, targets, open items.
3. `docs/AAI-ATC-PYQ-PLAN.md` — what is readable, the labels, the drop protocol.
4. `content-engine/aatc/types/pyq.md` — the writing rules.
5. `docs/AAI-ATC-PROGRESS.md` — the tracker.
