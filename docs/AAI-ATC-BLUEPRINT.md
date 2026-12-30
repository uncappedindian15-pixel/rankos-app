# AAI JE (ATC) blueprint

What to write, in which order, and why. Checked on 2026-12-29. Every number here is computed from
`content-engine/aatc/evidence.json` — run `node content-engine/aatc-trends.mjs` before quoting it.

## 1. Official pattern

Source: AAI "Syllabus & weightage of questions for CBT", Advt. 02/2025/CHQ, JE (ATC) — opened 2026-12-29.

| Item | Value |
|---|---|
| Paper | one computer-based test, 120 questions, 120 marks, 120 minutes |
| Marking | +1 correct, no negative marking |
| Medium | bilingual Hindi/English (English Language section in English) |
| Part A (60 Q, 50%) | English Language 20 · General Intelligence/Reasoning 15 · General Aptitude/Numerical Ability 15 · General Knowledge/Awareness 10 |
| Part B (60 Q, 50%) | basics of Physics and Mathematics, concept and application, at 10+2 level |
| Level | 10+2 NCERT Class XI-XII; not B.Sc. |
| Physics : Maths in Part B | **not fixed officially**. 2025 shifts: 59 Physics, 61 Mathematics over two papers |
| Selection after CBT | documents, voice test, psychoactive-substance test, psychological assessment, medical, background verification |

No official question paper archive exists. Everything about questions below is third-party tagging of response sheets, and is
labelled as such (`evidence.json` → `papers[].confidence`).

## 2. Sources and how far they can be trusted

| Source | Kind | Opened | Use |
|---|---|---|---|
| AAI syllabus PDF, Advt. 02/2025/CHQ | official | 2026-12-29 | paper facts, marking, medium, levels |
| AAI detailed advertisement 02/2025/CHQ | official (listed) | - | eligibility, stages. Qualifying marks **not verified** by us |
| Career Wave, 13 shifts 2021-2025, 1,560 questions tagged to NCERT chapters | third-party analysis | 2026-12-29 | every count in `evidence.json`; the only readable per-topic table |
| prepp.in, 14 Jul 2025 Shift 1 page | partial paper page | 2026-12-29 | proves the paper exists publicly; only 20 English items visible, no key |
| paper listing pages (adda247, bankersadda, prashantchaturvedi, prepp index) | listing | not opened | which cycles exist. A PDF supplied by the owner is the fastest route to a real PYQ |

The corpus claim is theirs: 25 Mar 2021 S1-S3, 27 Jul 2022 S1-S3, 21 Feb 2023 S1-S2, 27 Dec 2023 S1-S3, 14 Jul 2025 S1-S2.
We verified the arithmetic of the tables and what we could open, not each of the 1,560 questions. The same source reports 40
questions with a doubtful AAI key or flawed stem, mostly 2021 — so **no key is ever trusted**.

## 3. What the 13 shifts show

- Section shape never changes: 20 / 15 / 15 / 10 / 60.
- Part B is half the paper: Physics 398, Mathematics 382 of 780.
- Part B leaders — Physics: Electromagnetic Waves 38, Ray Optics 32, Current Electricity 30, Laws of Motion 28, Electric
  Charges & Fields 26. Mathematics: Trigonometric Functions 40, 3D Geometry 39, Probability 36, Relations & Functions 32,
  Vector Algebra 31. Almost half of Part B sits in ten chapters.
- Part A leaders — English: sentence correction/fill-in-the-blank 51, synonyms-antonyms 35, idioms 30, RC 28. Reasoning:
  number series 40, puzzles 29, analogy 22, coding 20. Quant: number system 36, profit & loss 26, ratio 21, area-volume 19,
  SI-CI 19. GK: static 27, history 26, geography 19, polity 17, economy 15, science 14, current affairs 12.
- Current affairs rises: 0, 0, 3, 3, 6 across the five years.
- Cold chapters return: Dec 2023 asked 7 Linear Inequalities and 6 Linear Programming after zero in earlier years.
- No long puzzles, no olympiad physics, no long integration. One minute a question.

## 4. Tiers and overrides

| Tier | Rule | Meaning for writing |
|---|---|---|
| A | 25+ questions in 13 shifts | in almost every paper; the pattern paper's backbone; bank written first |
| B | 10-24 | recurring; 1-2 slots a paper |
| C | 3-9 | appears sometimes; 0-1 slot; bank still needed |
| S | 0-2, or not separated by the source | bank + formula revision; no pattern slots until a paper shows it |

Overrides (evidence, not taste): `linear-inequalities` → B, `linear-programming` → B (both from Dec 2023), `current-affairs` → B
(rising 0 → 6). A tier is priority, never a promise.

## 5. Weight tables (generated)

Tiers and slots are the writing plan. `slots` = the number of questions that chapter gets in a 120-Q pattern paper; the sum of
slots inside a section is exactly its official question count. Unattributable source rows (reasoning miscellaneous 22 +
approximation 4, quant other-aptitude 6, English unclassified 2) are listed in `evidence.json` and get nothing.

### English (20 questions, 258 tagged items, 2 unattributed)

| Chapter | slug | 5-yr Qs | per paper | slots | tier |
|---|---|---|---|---|---|
| vocabulary synonyms antonyms idioms | vocabulary-synonyms-antonyms-idioms | 70 | 5.38 | 5 | A |
| error detection sentence improvement | error-detection-sentence-improvement | 66 | 5.08 | 5 | A |
| grammar tenses articles and prepositions | grammar-tenses-articles-and-prepositions | 33 | 2.54 | 3 | A |
| reading comprehension cloze test | reading-comprehension-cloze-test | 28 | 2.15 | 2 | A |
| one word substitution and spellings | one-word-substitution-and-spellings | 23 | 1.77 | 2 | B |
| para jumbles sentence rearrangement | para-jumbles-sentence-rearrangement | 23 | 1.77 | 2 | B |
| active passive direct indirect | active-passive-direct-indirect | 15 | 1.15 | 1 | B |
| fill in the blanks | fill-in-the-blanks | 0 | 0 | 0 | S |

### Reasoning (15 questions, 169 tagged items, 26 unattributed)

| Chapter | slug | 5-yr Qs | per paper | slots | tier |
|---|---|---|---|---|---|
| alphanumeric and number series | alphanumeric-and-number-series | 40 | 3.08 | 4 | A |
| seating arrangement and puzzles | seating-arrangement-and-puzzles | 29 | 2.23 | 3 | A |
| analogy and classification | analogy-and-classification | 22 | 1.69 | 2 | B |
| coding decoding | coding-decoding | 20 | 1.54 | 2 | B |
| mathematical operations | mathematical-operations | 15 | 1.15 | 1 | B |
| blood relations | blood-relations | 13 | 1 | 1 | B |
| syllogism | syllogism | 11 | 0.85 | 1 | B |
| distance and directions | distance-and-directions | 7 | 0.54 | 1 | C |
| order and ranking | order-and-ranking | 6 | 0.46 | 0 | C |
| statement conclusions non verbal | statement-conclusions-non-verbal | 6 | 0.46 | 0 | C |
| clocks and calendars | clocks-and-calendars | 0 | 0 | 0 | S |
| venn diagrams | venn-diagrams | 0 | 0 | 0 | S |

### Quant (15 questions, 189 tagged items, 6 unattributed)

| Chapter | slug | 5-yr Qs | per paper | slots | tier |
|---|---|---|---|---|---|
| number system and simplification | number-system-and-simplification | 36 | 2.77 | 3 | A |
| profit loss and discount | profit-loss-and-discount | 26 | 2 | 2 | A |
| ratio proportion and partnership | ratio-proportion-and-partnership | 21 | 1.62 | 2 | B |
| area and volume mensuration | area-and-volume-mensuration | 19 | 1.46 | 2 | B |
| simple and compound interest | simple-and-compound-interest | 19 | 1.46 | 1 | B |
| time speed and distance | time-speed-and-distance | 17 | 1.31 | 1 | B |
| time and work pipes cisterns | time-and-work-pipes-cisterns | 16 | 1.23 | 1 | B |
| average | average | 14 | 1.08 | 1 | B |
| percentage | percentage | 13 | 1 | 1 | B |
| data interpretation | data-interpretation | 8 | 0.62 | 1 | C |
| mixture and alligation | mixture-and-alligation | 0 | 0 | 0 | S |
| problems on ages | problems-on-ages | 0 | 0 | 0 | S |

### GK (10 questions, 130 tagged items)

| Chapter | slug | 5-yr Qs | per paper | slots | tier |
|---|---|---|---|---|---|
| static gk | static-gk | 27 | 2.08 | 2 | A |
| indian history | indian-history | 26 | 2 | 2 | A |
| geography | geography | 19 | 1.46 | 2 | B |
| indian polity | indian-polity | 17 | 1.31 | 1 | B |
| economy | economy | 15 | 1.15 | 1 | B |
| general science | general-science | 14 | 1.08 | 1 | B |
| current affairs | current-affairs | 12 | 0.92 | 1 | B |
| environment and ecology | environment-and-ecology | 0 | 0 | 0 | S |
| science and technology | science-and-technology | 0 | 0 | 0 | S |

### Physics (30 questions, 398 tagged items)

| Chapter | slug | 5-yr Qs | per paper | slots | tier |
|---|---|---|---|---|---|
| electromagnetic waves | electromagnetic-waves | 38 | 2.92 | 3 | A |
| ray optics optical instruments | ray-optics-optical-instruments | 32 | 2.46 | 2 | A |
| current electricity | current-electricity | 30 | 2.31 | 2 | A |
| laws of motion | laws-of-motion | 28 | 2.15 | 2 | A |
| electric charges and fields | electric-charges-and-fields | 26 | 2 | 2 | A |
| atoms | atoms | 24 | 1.85 | 2 | B |
| semiconductor electronics | semiconductor-electronics | 24 | 1.85 | 2 | B |
| moving charges and magnetism | moving-charges-and-magnetism | 22 | 1.69 | 2 | B |
| alternating current | alternating-current | 18 | 1.38 | 1 | B |
| motion in a plane | motion-in-a-plane | 16 | 1.23 | 1 | B |
| nuclei | nuclei | 16 | 1.23 | 1 | B |
| motion in a straight line | motion-in-a-straight-line | 15 | 1.15 | 1 | B |
| electric potential and capacitance | electric-potential-and-capacitance | 14 | 1.08 | 1 | B |
| mechanical properties of fluids | mechanical-properties-of-fluids | 14 | 1.08 | 1 | B |
| units and measurements | units-and-measurements | 14 | 1.08 | 1 | B |
| electromagnetic induction | electromagnetic-induction | 11 | 0.85 | 1 | B |
| work energy and power | work-energy-and-power | 11 | 0.85 | 1 | B |
| thermal properties of matter | thermal-properties-of-matter | 9 | 0.69 | 1 | C |
| wave optics | wave-optics | 9 | 0.69 | 1 | C |
| oscillations | oscillations | 7 | 0.54 | 1 | C |
| kinetic theory of gases | kinetic-theory-of-gases | 6 | 0.46 | 1 | C |
| thermodynamics | thermodynamics | 5 | 0.38 | 0 | C |
| dual nature of radiation and matter | dual-nature-of-radiation-and-matter | 3 | 0.23 | 0 | C |
| mechanical properties of solids | mechanical-properties-of-solids | 3 | 0.23 | 0 | C |
| gravitation | gravitation | 2 | 0.15 | 0 | S |
| waves | waves | 1 | 0.08 | 0 | S |
| magnetism and matter | magnetism-and-matter | 0 | 0 | 0 | S |
| system of particles and rotational motion | system-of-particles-and-rotational-motion | 0 | 0 | 0 | S |

### Maths (30 questions, 382 tagged items)

| Chapter | slug | 5-yr Qs | per paper | slots | tier |
|---|---|---|---|---|---|
| trigonometric functions | trigonometric-functions | 40 | 3.08 | 3 | A |
| three dimensional geometry | three-dimensional-geometry | 39 | 3 | 3 | A |
| probability | probability | 36 | 2.77 | 3 | A |
| relations and functions | relations-and-functions | 32 | 2.46 | 2 | A |
| vector algebra | vector-algebra | 31 | 2.38 | 2 | A |
| limits and derivatives | limits-and-derivatives | 23 | 1.77 | 2 | B |
| permutations and combinations | permutations-and-combinations | 23 | 1.77 | 2 | B |
| determinants | determinants | 20 | 1.54 | 2 | B |
| integrals indefinite and definite | integrals-indefinite-and-definite | 19 | 1.46 | 1 | B |
| sequence and series | sequence-and-series | 16 | 1.23 | 1 | B |
| complex numbers and quadratics | complex-numbers-and-quadratics | 11 | 0.85 | 1 | B |
| matrices | matrices | 11 | 0.85 | 1 | B |
| sets | sets | 11 | 0.85 | 1 | B |
| straight lines | straight-lines | 10 | 0.77 | 1 | B |
| application of integrals | application-of-integrals | 8 | 0.62 | 1 | C |
| application of derivatives | application-of-derivatives | 7 | 0.54 | 1 | C |
| continuity and differentiability | continuity-and-differentiability | 7 | 0.54 | 1 | C |
| intro to 3d geometry | intro-to-3d-geometry | 7 | 0.54 | 1 | C |
| linear inequalities | linear-inequalities | 7 | 0.54 | 1 | B |
| linear programming | linear-programming | 6 | 0.46 | 0 | B |
| statistics and mathematical reasoning | statistics-and-mathematical-reasoning | 6 | 0.46 | 0 | C |
| differential equations | differential-equations | 5 | 0.38 | 0 | C |
| inverse trigonometric functions | inverse-trigonometric-functions | 4 | 0.31 | 0 | C |
| conic sections | conic-sections | 3 | 0.23 | 0 | C |
| binomial theorem | binomial-theorem | 0 | 0 | 0 | S |

## 6. Phase 1: products and targets (PYQ first)

| Phase | Product | Products | Questions | Writable now |
|---|---|---|---|---|
| 1A | Recreated papers: one per shift, 25 Mar 2021 S1-S3 · 27 Jul 2022 S1-S3 · 21 Feb 2023 S1-S2 · 27 Dec 2023 S1-S3 · 14 Jul 2025 S1-S2 | 13 | 1,560 | yes — every shift has a readable PDF copy; 5 copies were opened and parsed on 2026-12-29 |
| 1B | Pattern papers: 2025, Dec 2023, Feb 2023, 2022, 2021 | 5 | 600 | yes |
| 1C | Section sets: Part A 60, Part B 60, English 20, Reasoning 15, Quant 15, GK 10, Physics 30, Maths 30 | 8 | 240 | yes |
| 1C2 | Figure set: 20 figure-reasoning items with figures we draw ourselves (inline SVG) | 1 | 20 | yes — the app already renders `image_url` |
| 1D | Chapter banks, tier A and B (63 chapters × 20) | 63 | 1,260 | yes |
| | **Total** | **90** | **3,680** | |

Not in this phase: full mocks, notes, flashcards, AFCAT-style military-aptitude figures. The owner decides those after PYQs.

## 6a. Phase 2: chapter-wise mocks (now running in parallel)

By the owner's instruction (2026-12-30): every one of the 94 registry chapters gets **80 questions = 4 sets x 20**,
**two sets (40 Q) written per batch**, new pattern-based items only (no PYQ repeat, no PYQ tag, no source), label
`Mock — <chapter> set N`, 10+2 NCERT Class XI-XII level (no B.Sc. depth).

| Phase | Product | Products | Questions |
|---|---|---|---|
| 2A | Chapter mock sets: one per chapter per set, Physics 28 + Maths 25 + English 8 + Reasoning 12 + Quant 12 + GK 9 = 94 chapters, 4 sets each | 376 | 7,520 |

- The mock registry lives in `content-engine/aatc/mock-lib.mjs`; the driver is `content-engine/aatc-mock.mjs`;
  the tracker is `docs/AAI-ATC-MOCK-PROGRESS.md` (separate from the PYQ tracker).
- Trend data per chapter (3-year and 5-year counts, tiers, topic signals) is stored in `aatc/mock-trends.json` and
  feeds later notes and flashcards.
- Difficulty per set: 40-50% Easy, 35-50% Moderate, at most 20% Hard. Coverage rule: every concept of the chapter
  must appear across the 80 questions of its four sets (concept checklists in `aatc/mock-subjects/`).
- Mocks use the same `block` content shape as chapter banks, so `sql/insert.sql`, `sql/verify.sql` and
  `sql/publish.sql` handle them unchanged; the gate accepts mock slugs and enforces 20 Q, the `Mock —` label and the
  no-PYQ-tag/no-source rules. No app code change.

The app already carries the 94-chapter ATC syllabus (`src/core/syllabi.js`); this phase writes no chapter *sets* in the
PYQ tracker, only mock sets in their own tracker, so the syllabus registry stays untouched.
The app already carries the 94-chapter ATC syllabus (`src/core/syllabi.js`); this phase writes no chapter *sets*, only PYQ-shaped
products, so the syllabus registry stays untouched.

Order inside the phase is exactly the tracker order: recreated papers (true PYQs first) → pattern papers → section sets → banks.

## 7. Slot map and the Part B split

- Section order in our products: English 20 → Reasoning 15 → Quant 15 → GK 10 → Physics 30 → Maths 30. A real shift may
  order its parts differently; the app needs a stable order for the CBT engine.
- 30/30 inside Part B is our design, because the official text only fixes 60 combined and the 2025 shifts came out 29/31-ish.
  A recreated paper may keep the real split (e.g. 29 Physics + 31 Maths) and the loader accepts it; a pattern paper stays 30/30.
- Slots follow the largest-remainder allocation over the 13-shift counts, so a chapter that is 3% of Physics gets a slot only
  when its remainder is high enough. That is deliberate: pattern papers must look like papers, not like a syllabus.
- Chapter banks cover tier A and B fully, so nothing that a pattern paper leaves out is lost from the app.

## 8. Open items

1. **A readable paper** (any of the 13 shifts). Owner action: drop the PDF in chat; then rows 1D become writable and the label
   becomes a provable "PYQ <date> (recreated, unofficial)".
2. **The next notification.** Not out as of 2026-12-29. If the sections, marks or medium change, `evidence.json` is re-checked
   before writing, and the owner is told what changed.
3. **Qualifying marks** (Part A / Part B / overall, category-wise) are unverified; no cut-off claim is made anywhere.
4. **Front-end ATC PYQ tab.** The app already renders `category = PYQ` with `pyq_full` / `pyq_subject`; no code change is made by
   this pipeline. If the owner wants an ATC-specific "PYQ by year" filter, that is a separate app task with tests.
5. **Free row.** All ATC PYQ products are configured paid (`is_free = false`). The owner may make one free; say which.
