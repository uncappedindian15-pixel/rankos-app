# TYPE PROMPT: AAI JE (ATC) chapter mock sets (4 x 20 per chapter)

This is the **chapter-mock phase** of the AAI ATC pipeline. It runs after the PYQ phase and never touches
PYQ papers, section sets or banks. One chapter = **80 questions = 4 sets x 20 questions**.

## 1. The product

| Product | `content_type` | Size | Label shown to students | What it may contain |
|---|---|---|---|---|
| Chapter mock set | `block` | 20 Q / 20 min | `Mock <Subject> <Chapter> set <N> (not a PYQ)` | new items on **one chapter only**, pattern-based |

- Slug: `aai-je-atc-mock-<chapter-slug>-s<1..4>`. Question ids: `<slug>-q001 .. q020`.
- **Every item is new.** A mock never repeats a stored PYQ item, never copies a PYQ stem, and never carries a
  `PYQ ...` tag. The tag is exactly `Mock — <Subject> <Chapter> set <N>`; `source` is `null`.
- **B.Sc. level is banned.** Part B (Physics, Maths) stays at 10+2 NCERT Class XI-XII: formula, substitution,
  one unit conversion, one graph or one order. No derivations, no olympiad depth, no engineering-level maths.
- The trend numbers (3-year and 5-year) are a **description of what AAI asked**, not a promise of what will come.
  Never write "will come", "sure-shot", "guaranteed".

## 2. The four sets of one chapter (80 questions together)

The 80 questions of a chapter are **one planned unit**, written as two batches of two sets:

| Set | Role | What it tests |
|---|---|---|
| Set 1 | Foundation | every core NCERT concept of the chapter, direct formula / direct fact, clean numbers |
| Set 2 | Exam level | 2021-2025 PYQ-pattern variants: the same concept asked the way AAI asks it (new numbers, new wording) |
| Set 3 | Speed & application | ratio/proportionality, graphs, 2-step numericals, one-minute solves |
| Set 4 | Trap & concept check | statement-based items, sign/unit traps, tricky options, the fine distinctions |

**Concept coverage is the hard rule.** Across the 80 questions of a chapter, **every concept in the chapter's
concept checklist must appear** — at least one item per concept, spread across the four sets. The checklist lives
in the subject mock prompt (`content-engine/aatc/mock-subjects/<subject>.md`). Do not spend all 80 questions on
the 3-year favourites and leave a concept untested; do not write 80 clones of one PYQ.

Writing order inside a chapter: set 1, then set 2 (batch 1); set 3, then set 4 (batch 2). Two sets per batch,
made carefully — never four sets in one go.

## 3. Difficulty, letters, sub-types

- Per set of 20: **40-50% Easy (8-10), 35-50% Moderate, at most 20% Hard (<=4)**. One minute per question is the test.
- Answer letters: the exact string printed by `node content-engine/aatc-mock.mjs <slug>` (balanced, never three in a row).
  Do not reshuffle after writing: the string is the check.
- Variety: at most 2 items of one sub-type in a row; change the direction of asking (find the result, find the
  start, compare, identify the wrong one), not only the numbers.
- Banned: "All of the above", "None of the above" (max 1 "none of these" per set), double negatives, joke options,
  "NOT/EXCEPT" more than twice per set (capitals), `$` outside Physics/Maths, opinion items.

## 4. Solution blocks (same three colours as core.md)

| block | for AAI ATC mocks |
|---|---|
| `short_trick` (green, <=180) | the formula + substitution, or the one-line method / memory hook. **Ends with the answer letter.** |
| `detailed` (blue, <=450) | 2-4 lines: working, the concept name, and one related fact/formula the same chapter can also ask. |
| `exam_trap` (red, <=220) | the exact mistake a student makes and which wrong option it produces. |

Three different things, short, no filler. Hindi blocks explain in Hindi, not transliterated English.
Because there is **no negative marking**, every item is answerable by a prepared student in under a minute —
teach "attempt all" inside the trap block where it fits naturally.

## 5. Language

- English section: `question.hi` = `question.en`, `options.hi` = `options.en`. Solutions stay bilingual.
- Every other section: real Hindi stem and options; numbers identical to English.
- Standard terms as in `content-engine/aatc/exam.md` (विद्युत क्षेत्र, धारिता, सदिश, सारणिक, प्रायिकता,
  त्रिकोणमितीय फलन, सीमा, अवकलन, समाकलन, औसत, अनुपात, लाभ, हानि, ब्याज, चाल, त्वरण, बल, ऊर्जा, शक्ति …).
- Physics/Maths may use `$...$` for formulae; no other section may.

## 6. Verification (mandatory, before the gate)

1. **Blind solve** every item from the stem and options only; then compare with the key.
2. **Physics/Maths**: compute every number and every distractor with code (node/python). Units checked.
   Reasoning puzzles/series: brute-force the arrangement or the rule.
3. **Facts (GK)**: static facts certain; anything that can change carries "as of <month year>" in the stem and is
   confirmed by two sources.
4. **Attack**: for each wrong option ask "could a topper defend a different reading?" If yes, rewrite.
5. **Hindi read**: read the Hindi alone; it must be solvable without the English. Numbers must match.
6. **Concept coverage**: after the 80 questions of a chapter are written, tick every concept in the chapter's
   checklist. A concept with zero items is a failed chapter — add items before the gate.
7. **No PYQ repeat**: compare every new stem against the stored ATC questions (read them from Supabase first).
   Drop and record anything uncertain.

## 7. Gate, upload, mark

```bash
node content-engine/check-pyq.mjs /tmp/aatc/<slug>.json <slug>   # PROBLEMS must be empty; copy the md5
# then a copy of aatc/sql/insert.sql, filled outside the repo (category 'Mock')
# then aatc/sql/verify.sql  (problems = null)
node content-engine/aatc-mock.mjs --mark <slug> draft
```

- Payload lives in `/tmp/aatc/<slug>.json` and a filled SQL copy outside the repo. Nothing with question text is committed.
- `is_published = false` always. Mark `draft`; the owner publishes from Admin Studio, then the tracker says `live`.
- A published row that is later corrected needs `version = version + 1` and the md5 recomputed.

## 8. Question object for the database

Same object shape as the PYQ phase (see `types/pyq.md` section 8 for the field layout), with these mock fields:

- `id` = `aai-je-atc-mock-<chapter>-s<N>-q<001..020>`
- `pyq_tag` = exactly `Mock — <Subject> <Chapter> set <N>`
- `source` = `null` (always)
- `subject` = the section app (`Physics`, `Maths`, `English`, `Reasoning`, `Quant`, `GK`)
- `chapter` = the chapter slug of this mock set (all 20 items)
- `difficulty` = `Easy` / `Moderate` / `Hard`
- `question` = `{ en, hi }` — English section: `hi` is a copy of `en`
- `options` = `{ en: [4], hi: [4] }` — English section: `hi` is a copy of `en`
- `correct_index` = the 0-based index of the right option
- `solution` = `{ short_trick: {en, hi}, detailed: {en, hi}, exam_trap: {en, hi} }`, each block ending its
  `short_trick` with the answer letter
