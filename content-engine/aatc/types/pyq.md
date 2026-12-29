# TYPE PROMPT: AAI JE (ATC) previous-year practice

This is the first phase of the AAI ATC pipeline. Everything else (mocks, notes, cards) waits until the owner says so.

## 1. Four products, four honest labels

| Product | `content_type` | Size | Label shown to students | What it may contain |
|---|---|---|---|---|
| Recreated paper | `pyq_full` | 120 Q / 120 min | `PYQ 14 Jul 2025 S1 (recreated, unofficial)` | only items you are reading from a paper copy |
| Pattern paper | `pyq_full` | 120 Q / 120 min | `2025 pattern (not a PYQ)` | new items built on the 13-shift slot map |
| Section set | `pyq_subject` | 10-60 Q | `pattern-based until a source paper is read` | new items, section-shaped like a real shift |
| Chapter bank | `block` | 20 Q | `A / B tier bank` | sourced items first, new items after |

Never mix silently: a pattern paper has **no** PYQ tag anywhere, and a recreated paper has a source on **every** item.

## 2. Sources, honestly

- All 13 shifts (Mar 2021 - Jul 2025) have a question-paper PDF copy that our tools can read. Five were opened and parsed on
  2026-12-29 (2021 S1, 2022 S1, 2023 Feb S1, 2023 Dec S1, 2025 S1); the rest are the same hosts, same listing, and are
  opened before their paper is written. The table lives in `docs/AAI-ATC-PYQ-PLAN.md` §1.1.
- A copy is never a clean paper: figures are image placeholders, some 2023 Feb stems are cut, Hindi is missing or garbled,
  and the printed ticks are a reprint key that has been wrong. So a recreated paper lands near **95-110 of 120** items.
  The row shows the real count and the dropped question IDs go into the handover. Never pad a drop with an invented item.
- A paper you have not opened is not a source. Open the PDF, read the item, then write it. Do not "remember" a paper.
- No paywalled content, no coaching PDF text, no re-typed questions from a paid test series. Wording of a sourced item may be
  cleaned (typo, broken option, two defensible answers) and the change is listed in `docs/AAI-ATC-PYQ-PLAN.md`.
- The reprint keys are not AAI's and this exam has 40 reported doubtful keys across 13 shifts. Solve blind first; if our
  answer disagrees with a printed tick, our working wins only after a second method and, for facts, a source. If the stem
  cannot be fixed to one answer, leave the item out and list it.

## 2.1 Figures: ours only, in one set

- `image_url` is a real field: one picture per question, under the stem, rendered by the CBT engine, Revise and Scorecard.
- A **recreated paper carries no image**. The PDF copies show every figure as `[Image: Xn]`, so the original picture cannot
  be redrawn; those items are dropped and counted. Guessing a figure is worse than dropping an item.
- Figures we ship are **drawn by us**: `data:image/svg+xml` with a `viewBox`, ≤ 20,000 chars, no `<script>`, no event
  handler, no external `href`. Draw from a rule (mirror axis, fold line, series step, dice net), render it, look at it, then
  write the item. That is the `aai-je-atc-figure-reasoning-20` set, labelled pattern — never a PYQ.
- Options stay text. A question whose options would need pictures (e.g. four candidate figures) is not written: the app
  shows one picture per question.

## 2.2 GK and dates: three buckets

| Bucket | Example | Where it may go |
|---|---|---|
| Static / record fact | Article 368, pH range, Khilafat movement, longest river stretch | everywhere, no date needed |
| Dated fact, still true | "awarded the Bharat Ratna in 2014", "formed in 1965" | recreated paper and banks, **year inside the stem** |
| Fact that has changed since the paper | "current CEO", "latest winner", "present strength" | dropped from a recreated paper; in a bank only with the current value and its year, re-checked before the cycle |

The gate warns on `current / latest / present / now / recent / today` in a GK stem with no year. The tracker rule still
stands: dated GK rows are re-checked in the week before the exam, and every edit raises `version`.

## 3. Slot discipline (this is what makes it exam-oriented)

`node content-engine/aatc-next.mjs` prints the slot map of the product: every slot has a chapter, taken from the 13-shift
weight table. Follow it.

- Full paper: English 20 → Reasoning 15 → Quant 15 → GK 10 → Physics 30 → Maths 30. Section totals are never changed,
  except that a recreated paper may drop items (figure-only or broken) down to 95 total, with no section losing more than a
  quarter of its items.
- Pattern papers use the slot map exactly. Recreated papers use the real paper's own chapter mix; sections stay 20/15/15/10/60.
- A `pyq_subject` section set takes its slots from the same map, scaled to the set size.
- An English RC slot is one short passage with 2 questions (or a 2-blank cloze). Never 2 unrelated passages.
- A slot is a chapter, not a sub-type: inside `error-detection-sentence-improvement` alternate error spot, sentence
  improvement and preposition/blank so no three items in a row look the same.
- A chapter with 0 slots still matters for revision; it appears in its bank, not in a pattern paper.

## 4. Difficulty and answer letters

- Per product: **40-50% Easy, 35-50% Moderate, at most 20% Hard**. One minute per question is the test.
- Part B: a Hard item means a two-concept step or a fine distinction (e.g. rms vs peak), never a five-line manipulation.
- Part A: Hard means a trap, not arithmetic length.
- Answer letters: exactly the string printed by the tool for each section (`--slots` or the TASK block); it is balanced and
  never three in a row. Do not reshuffle after writing: the string is the check.
- Numbers in options ascend naturally where the answer letter allows.

## 5. Solution blocks (same three colours as core.md)

| block | for AAI ATC |
|---|---|
| `short_trick` (green, ≤180) | Physics/Maths: the formula, the substitution, the answer. Part A: the one-line method or memory hook. Ends with the answer letter. |
| `detailed` (blue, ≤450) | 2-4 lines: working, the concept name, and one related fact/formula the same chapter can also ask. |
| `exam_trap` (red, ≤220) | the exact mistake and which wrong option it creates — e.g. "used rms instead of peak → option B". |

No full-page derivation. No "as we know". Hindi blocks explain in Hindi, not in transliterated English.

## 6. Verification (mandatory, before the gate)

1. **Blind solve** every item from the stem and options only; then compare with the key.
2. **Physics/Maths**: compute with code from the numbers in the stem (node/python). Compute every distractor too. Units checked.
   Reasoning series/puzzles: brute-force the arrangement.
3. **Facts (GK)**: static facts must be certain; anything that changes carries "as of <month year>" in the stem and is
   confirmed by two independent sources.
4. **Attack**: for each wrong option ask "could a topper defending a different reading be right?" If yes, rewrite.
5. **Hindi read**: read the Hindi alone; it must be solvable without the English. Numbers must match.
6. **Whole set**: compare Q16-Q20 with Q1-Q5 in a paper and Q16-Q20 with Q1-Q5 in a bank. The tail is where quality dies.
7. Drop and record. Fewer items with a clean key beat a full paper with doubts.

## 7. Gate, upload, mark

```bash
node content-engine/check-pyq.mjs /tmp/aatc/<slug>.json <slug>   # PROBLEMS must be empty; copy the md5
# then a copy of aatc/sql/insert.sql, filled outside the repo
# then aatc/sql/verify.sql  (problems = null)
node content-engine/aatc-next.mjs --mark <slug> draft
```

- Payload lives in `/tmp/aatc/<slug>.json` and a filled SQL copy outside the repo. Nothing with question text is committed.
- `is_published = false` always. Mark `draft`; the owner publishes from Admin Studio, then the tracker says `live`.
- A published row that is later corrected needs `version = version + 1` and the md5 recomputed.

## 8. Question object for the database

Same object as the chapter set, plus the ATC fields:

```json
{
  "id": "aai-je-atc-pattern-2025-q001",
  "pyq_tag": "Pattern 2025",
  "source": null,
  "subject": "English",
  "chapter": "vocabulary-synonyms-antonyms-idioms",
  "difficulty": "Easy",
  "question": { "en": "...", "hi": "..." },
  "options": { "en": ["...", "...", "...", "..."], "hi": ["...", "...", "...", "..."] },
  "correct_index": 2,
  "solution": {
    "short_trick": { "en": "... C.", "hi": "... C." },
    "detailed": { "en": "...", "hi": "..." },
    "exam_trap": { "en": "...", "hi": "..." }
  }
}
```

`correct_index` is 0-based. `source` is required for a recreated paper and must be exactly the id recorded against that
paper in `evidence.json` (for example `prepp-2022-07-27-s1`); the gate refuses any other value. It must be `null` for
pattern content.

## 9. What "world class" means here, in one line

Every question sits in a slot the last 13 shifts earned, at the real level, correct under our own solving, with a solution
that teaches the next question of that type — and every claim about being a PYQ is provable by a source in `evidence.json`.
