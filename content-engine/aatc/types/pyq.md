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

- Readable by our tools on 2026-12-29: AAI's official syllabus PDF (paper facts) and **one partial paper page: 2025 Shift 1,
  English 20 items, no answer key**. Nothing else opens; the PDFs on paper-listing sites are behind logins or file gates.
- Therefore: a recreated 120-Q paper **cannot be written yet**. Do not "remember" a paper. If the owner supplies a PDF
  (2021, 2022, Feb 2023, Dec 2023, Jul 2025 shifts), record it in `evidence.json` `sources` with `opened` = today and
  `confidence`, then the recreated paper becomes writable.
- A partial source is used as a **partial set**, not padded: 20 English items become `aai-je-atc-english-20`, not a 120-Q "2025 paper".
- No paywalled content, no coaching PDF text, no re-typed questions from a paid test series. Wording of a sourced item may be
  cleaned (typo, broken option, two defensible answers) and the change is listed in `docs/AAI-ATC-PYQ-PLAN.md`.
- AAI's own keys are unreliable in this exam (40 reported doubtful in 13 shifts). Solve blind first; if our answer disagrees
  with a printed key, our working wins only after a second method and, for facts, a source. If the stem cannot be fixed to one
  answer, leave the item out and list it.

## 3. Slot discipline (this is what makes it exam-oriented)

`node content-engine/aatc-next.mjs` prints the slot map of the product: every slot has a chapter, taken from the 13-shift
weight table. Follow it.

- Full paper: English 20 → Reasoning 15 → Quant 15 → GK 10 → Physics 30 → Maths 30. Section totals are never changed.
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

`correct_index` is 0-based. `source` is required for a recreated paper (`prepp-2025-s1` or the id recorded in
`evidence.json`), and must be `null` for pattern content.

## 9. What "world class" means here, in one line

Every question sits in a slot the last 13 shifts earned, at the real level, correct under our own solving, with a solution
that teaches the next question of that type — and every claim about being a PYQ is provable by a source in `evidence.json`.
