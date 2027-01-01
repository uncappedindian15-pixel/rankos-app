# AAI JE (ATC) content workflow

Separate from ICG and AFCAT. Everything ATC needs is in this folder, `content-engine/aatc-next.mjs`,
`content-engine/aatc-trends.mjs`, `content-engine/check-pyq.mjs` and `docs/AAI-ATC-*.md`.
The only shared file is `content-engine/core.md` (read only). `AGENTS.md`, `docs/HANDOFF.md`, ICG and AFCAT files are never edited
from here: those exams run in other Arena tabs.

Current phase, by the owner's instruction: **PYQs first**. Papers and pattern papers built on the 13-shift evidence,
then section sets, then chapter banks. Mocks now run in parallel as Phase 2 (`aatc-mock.mjs`), and notes and
flashcards come after the owner says so.

## Owner commands

| You type | What happens |
|---|---|
| `atc next` | the next unwritten product (paper → section set → chapter bank), with its full prompt, slot map and answer letters |
| `atc <slug>` | one product by slug, same prompt |
| `atc status` | counts per phase from the tracker, and the next slug |
| `atc trends` | what the 13 shifts (2021-2025) weigh: chapter table, slots, tiers, recent signals, gaps |
| `atc trends <subject>` | one subject: `english reasoning quant gk physics maths` |
| `atc source <label>` | record a paper PDF the owner supplied in `evidence.json` `sources`, then the recreated paper becomes writable |
| `atc publish` | the exact list of drafts; published only after the owner confirms that list |
| `mock next` | the next mock batch: two sets (40 Q) of one chapter, with its full prompt |
| `mock <slug>` | one mock set by slug, same prompt |
| `mock status` | mock progress per subject and chapter, and the next batch |

A plain `next` still means ICG. New chat: `docs/AAI-ATC-HANDOFF.md padho aur atc next karo` (Supabase connector on).
For mocks: `node content-engine/aatc-mock.mjs --status`, then `mock <slug>` or plain `node content-engine/aatc-mock.mjs`.

## Agent loop for `atc next`

1. `content-engine/aatc/sql/status.sql` on Supabase. The database is the truth; if a product exists there, mark it in the
   tracker instead of writing it again.
2. `node content-engine/aatc-next.mjs` prints the prompt itself. Follow it; do not rely on memory.
3. Read every ATC question already stored (all products, draft and live) before writing. Repeat nothing.
4. Write one product at a time: slot map → private plan → items → blind solve → code-check every physics/maths number →
   fact-check every GK item → read the Hindi alone.
5. Keep the payload in `/tmp/aatc/<slug>.json`. This repo is public: no question, option, key or payload is ever committed.
6. `node content-engine/check-pyq.mjs /tmp/aatc/<slug>.json <slug> --section <id>` → PROBLEMS empty, md5 copied.
7. Fill a copy of `sql/insert.sql` outside the repo and run it; then `sql/verify.sql` until `problems` is null.
8. `node content-engine/aatc-next.mjs --mark <slug> draft`.
9. Commit tracker metadata only, push, PR from the current Arena branch.
10. Report in simple Hinglish: what was made, count, verifier result, one sample with its answer, what was dropped, next.

## Agent loop for `mock next` (same loop, one set of 20)

Same steps, with the mock driver: `node content-engine/aatc-mock.mjs` prints a batch of **two sets (40 Q)** of one
chapter. Write both sets, gate each with `check-pyq.mjs` (it accepts mock slugs, enforces 20 Q, `Mock —` label, no
PYQ tag, no source), upload with `sql/insert.sql` (`category` = `Mock`), then
`node content-engine/aatc-mock.mjs --mark <slug> draft` for each. Tracking is `docs/AAI-ATC-MOCK-PROGRESS.md` —
**never** mixed into the PYQ tracker. New chat: `node content-engine/aatc-mock.mjs --status` then continue the next batch.

## Files

- `evidence.json`: the 13 shifts, per-topic counts, sources, confidence, trend signals, overrides, gaps. **Single source of numbers.**
- `lib.mjs`: weights, tiers, slot allocation, product list, answer letters. Read-only maths, no I/O beyond the evidence file.
- `mock-lib.mjs`: the mock registry — 376 sets (94 chapters x 4), their order, mock answer letters, next batch. Mock products stay separate from the PYQ `products()`.
- `mock-trends.json`: durable per-chapter trend data (3-year and 5-year counts, tiers, topic signals) for the mock phase, notes and flashcards.
- `mock-subjects/`: six subject mock prompts — the 80-question concept checklists and the must-know sheets the mocks draw from.
- `exam.md`: official paper facts, level, language, honesty, app settings, and the mock phase rules.
- `types/pyq.md`: the four PYQ products, labels, slot discipline, difficulty, solutions, verification, gate, upload.
- `types/mock.md`: the mock type rules — 4 sets x 20 per chapter, two sets per batch, labels, coverage, verification, upload.
- `subjects/`: six subject prompts with a card for every chapter (what AAI asks, the usual trap), plus the mock-set table.
- `sql/`: status, insert, verify, publish, audit — every query limited to `exam_id = 'aai-je-atc'`.
- `../aatc-next.mjs`: next product, status, tracker marks. Writes only `docs/AAI-ATC-PROGRESS.md`.
- `../aatc-mock.mjs`: the mock driver. Next batch (2 sets = 40 Q), one set by slug, status, tracker marks. Writes only `docs/AAI-ATC-MOCK-PROGRESS.md`.
- `../aatc-trends.mjs`: the trend engine. Prints the weight tables, slots, tiers, signals and gaps.
- `../check-pyq.mjs`: the gate. Shape, slots, slots' chapters, ids, bilingual parity, solutions, difficulty, letters, duplicates, label honesty, md5. Accepts mock slugs and enforces the 20-Q block shape with no PYQ/source.
- `../../docs/AAI-ATC-BLUEPRINT.md`: pattern, evidence, tiers, targets, order.
- `../../docs/AAI-ATC-PYQ-PLAN.md`: sources, labels, what can and cannot be made yet, the slot map.
- `../../docs/AAI-ATC-PROGRESS.md`: tracker. Supabase is the truth.
- `../../docs/AAI-ATC-HANDOFF.md`: what a new chat reads first.
- `TIPS.md`: sources, gate behaviour and the digest recipe learnt while building this (no content inside).

## Why the numbers are trusted

Every weight comes from `evidence.json`, whose counts come from one readable public tagging of 13 shifts, with the gaps stated
(`gaps`). The tests (`tests/aatcContentEngine.test.js`) fail if a table, a card, a tracker row or a slot sum drifts from it.
Nothing in this pipeline is allowed to say "PYQ" without a source that was readable on the day of writing.
