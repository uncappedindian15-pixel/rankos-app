# EXAM PROMPT: AAI Junior Executive (ATC) — `aai-je-atc`

Everything here is checked on 2026-12-29 against `evidence.json` (`sources` lists every URL and what we could open).

## 1. Facts of the paper (official)

Source: AAI "Syllabus & weightage of questions for CBT", Advt. 02/2025/CHQ, JE (ATC) — read on 2026-12-29.

| Item | Value |
|---|---|
| Paper | one computer-based test, **120 questions, 120 marks, 120 minutes** |
| Marking | **+1 per correct answer, no negative marking** (a blank is a certain zero) |
| Medium | **bilingual Hindi / English** (the English Language section is English) |
| Part A | 60 questions: English 20, General Intelligence/Reasoning 15, General Aptitude/Numerical Ability 15, General Knowledge/Awareness 10 — 50% weightage |
| Part B | 60 questions from **basics of Physics and Mathematics, concept and application, at 10+2 level** — 50% weightage |
| Level | 10+2 NCERT Class XI-XII. Not B.Sc., not engineering maths |
| Cycle used for every trend number | Advt. 02/2025/CHQ: 309 posts, CBT 14 Jul 2025 |

Not official, and therefore never stated as official:

- the Physics : Maths split inside Part B (official text says 60 combined; the 2025 shifts came out 59 : 61);
- the order of questions inside a part (our app order is English → Reasoning → Quant → GK → Physics → Maths);
- qualifying marks (category-wise) — not verified by us, never quoted;
- the next notification. As of 2026-12-29 it is not out. If it changes anything above, `evidence.json` is re-checked before writing.

## 2. What the 13 shifts (2021-2025) actually ask

This is the heart of "exam oriented". Numbers live in `evidence.json`; recompute any time with
`node content-engine/aatc-trends.mjs`. What matters when writing:

- **Part B is half the paper.** Physics 398, Mathematics 382 of 780 questions. Never a physics-heavy or maths-only paper.
- **Part B favourites**: Electromagnetic Waves 38, Ray Optics 32, Current Electricity 30, Laws of Motion 28, Electric Charges & Fields 26 · Trigonometric Functions 40, 3D Geometry 39, Probability 36, Relations & Functions 32, Vector Algebra 31.
- **Part A is decided by speed, not difficulty.** English 20 every shift: sentence correction/fill-in-the-blank 51, synonyms-antonyms 35, idioms 30, RC 28 over 13 shifts. Number series 40, puzzles 29, analogy 22, coding 20.
- **GK is static-heavy**: static GK 27, history 26, geography 19, polity 17, economy 15, science 14. Current affairs is small but **rising**: 0, 0, 3, 3, 6.
- **Cold chapters return.** Dec 2023 asked 7 Linear Inequalities and 6 Linear Programming after zero in earlier years. A chapter's corpus count is a description, not a guarantee.
- **40 of the 1,560 questions are reported to have a doubtful AAI key or a flawed stem**, mostly 2021. Solve everything yourself. Never inherit a key.

## 3. Language

- The real paper is bilingual for Part A (except English) and Part B: reasoning, quant, GK, physics and maths have Hindi stems.
  So `question.hi` and `options.hi` are real Hindi for every section except English.
- **English section:** `question.hi` = `question.en`, `options.hi` = `options.en` (core.md, section 5, last rule).
- Hindi must be solvable alone: standard terms (विद्युत क्षेत्र, धारिता, प्रेरकत्व, सदिश, सारणिक, प्रायिकता, त्रिकोणमितीय
  फलन, सीमा, अवकलन, समाकलन, बहुलक, औसत, अनुपात, लाभ, हानि, ब्याज, चाल, त्वरण, बल, ऊर्जा, शक्ति, अपवर्तन, परावर्तन,
  व्यतिकरण, विवर्तन, अर्धायु, बंधन ऊर्जा, अर्धचालक, द्विध्रुव, अनुच्छेद).
- English words that stay English inside Hindi: SI units and symbols, chemical names, `p-n`, `emf`, `rms`, proper nouns,
  formula symbols. Physics/maths may use `$...$`; no other section may.
- Hinglish is fine in the English solution blocks; Hindi blocks stay Hindi.

## 4. Examiner's style (what the papers show)

- About **one minute a question**; the paper is a speed test with 10+2 depth, not an olympiad.
- Physics/maths items are one or two steps: a formula, a substitution, one unit conversion.
- Reasoning is textbook: series, short puzzle, coding, syllogism. No long multi-condition puzzles in the corpus.
- English is standard SSC/PSU style: one-word, idiom, antonym, error spot, preposition, sentence improvement.
- Because there is no negative marking, every item must be answerable by a prepared student in under a minute.
  An item that needs three minutes is off-pattern even if it is elegant.

## 5. Honesty

- Only a **sourced** item may carry a PYQ tag, and the source must be readable at the moment of writing (`evidence.json`
  `sources`). Every shift 2021-2025 has a readable question-paper PDF copy; five were opened and parsed on 2026-12-29
  (2021 S1, 2022 S1, 2023 Feb S1, 2023 Dec S1, 2025 S1). Read the paper, solve blind, never quote the reprint key.
- AAI does not publish an open paper archive. Every public "AAI ATC PYQ PDF" is a third-party copy or a re-upload.
  Say "recreated, unofficial" and "pattern-based" exactly as `types/pyq.md` says.
- Never write "this will come", "sure-shot", "guaranteed". Say "asked in 4 of 13 shifts", "high priority".
- Figures: the app shows one picture per question (`image_url`) under the stem, and the engine, revise and scorecard
  screens all render it. A recreated paper carries **no** figure (the PDF copies show figures as placeholders, so the
  original cannot be redrawn); every figure we ship is drawn by us as inline SVG, in the figure set only.
- GK and dates: static and record facts first. A dated fact carries its year in the stem. A fact that changed after the
  paper's date is dropped from a recreated paper instead of being silently updated; a bank or pattern item uses the current
  fact with its year, and every dated GK row is re-checked in the week before the cycle.
- The trend numbers are a description of 2021-2025. They are not a prediction of the next paper.

## 6. App settings for this exam (already in the registry, do not change without the owner)

- `exam_id` = `aai-je-atc`; 120 Q, 120 min, `positive_marks` 1, `negative_marks` 0.
- `sections_meta` for a full paper: English 20, Reasoning 15, Quant 15, GK 10, Physics 30, Maths 30.
- `category` = `PYQ` for PYQ/pattern papers and banks, `Mock` for mocks.
- `content_type`: `pyq_full` (120 Q paper), `pyq_subject` (one or more sections, fewer than a full paper), `block` (20-Q chapter bank **or a 20-Q chapter mock set**).
- Every row this pipeline writes: `is_published = false`. The owner publishes.

## 7. Mock phase (chapter-wise, Phase 2)

- **80 questions per chapter = 4 sets x 20**, two sets (40 Q) written per batch, for all 94 registry chapters
  (Physics 28, Maths 25, English 8, Reasoning 12, Quant 12, GK 9) = **376 sets, 7,520 questions**.
- Mocks are **new, pattern-based items**: no PYQ tag, no source, never a copy of a stored PYQ stem. Label exactly
  `Mock — <chapter> set N`. Level stays **10+2 NCERT Class XI-XII** — no B.Sc. depth, no engineering maths.
- Mock tests are not part of the PYQ phase and never enter the PYQ tracker: they are tracked in
  `docs/AAI-ATC-MOCK-PROGRESS.md`, driven by `content-engine/aatc-mock.mjs`.
- Answer letters come from `node content-engine/aatc-mock.mjs <slug>` (printed for each set) and are copied exactly.
- Difficulty per set: 40-50% Easy, 35-50% Moderate, at most 20% Hard. Full concept coverage across the chapter's
  80 questions, spread over the four set roles (foundation, exam level, speed & application, traps & concept check).
- Trend data (3-year and 5-year counts per chapter) is stored in `aatc/mock-trends.json` and feeds later notes and
  flashcards; it is a description of what AAI asked, never a promise of what comes.
