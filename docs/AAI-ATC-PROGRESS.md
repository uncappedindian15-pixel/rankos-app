# AAI JE (ATC) content tracker — PYQ phase

Status: `-` not started · `draft` uploaded, unpublished · `live` published · `dropped` removed from Supabase by
the owner's instruction (the reason is in the note under the table).
Supabase is the truth. If this table disagrees with `content-engine/aatc/sql/status.sql`, fix this table.
Changed by `node content-engine/aatc-next.mjs --mark <slug> <-|draft|live>`; `dropped` and the 2026-12-29 publish were
edited by hand because the tool cannot write either.
Writing order and targets: `docs/AAI-ATC-BLUEPRINT.md`. Product rules: `content-engine/aatc/types/pyq.md`.
ICG has its own tracker; AFCAT has its own. Nothing from either ever goes here.

Phase 1, by the owner's instruction: **PYQs first** — originally 13 recreated papers (1,560 Q) from readable paper
copies, 5 pattern papers (600 Q), 9 section sets (260 Q, one of them figures drawn by us), 63 chapter banks (1,260 Q)
= **3,680 questions**.

**Owner's decision, 2026-12-29: the PYQ line is 10 papers, and "10 papers kaafi hai".** The three 2021 shifts are out —
rows 11 and 12 were only 32 and 47 of 120 and have been deleted from Supabase, and row 13 has no usable source
(`AAI-ATC-PYQ-PLAN.md` §1.0bb). So the PYQ target is 10 papers / 1,200 questions, all published on 2026-12-29, and the
phase total above drops by 360 to **3,320 questions**.

Papers: rows 1-10 are the true PYQ papers that shipped — two 2025 shifts, three Dec 2023 shifts, two Feb 2023 shifts and
three Jul 2022 shifts — each recreated from a question-paper PDF copy that we open and read
(`docs/AAI-ATC-PYQ-PLAN.md`). Rows 11-13 are the dropped 2021 shifts. Rows 14-18 are pattern papers on the 13-shift slot
map, labelled "pattern (not a PYQ)". No row is ever filled from memory; a figure-only or broken item is dropped and
counted, never replaced.

## Papers (PYQ papers first, then pattern papers)

| # | Product | slug | Q | label | status |
|---|---|---|---|---|---|
| 1 | AAI ATC 14 Jul 2025, Shift 1 (Recreated, Unofficial) | aai-je-atc-pyq-2025-07-14-s1 | 120 | PYQ 14 Jul 2025, Shift 1 (recreated, unofficial) | live (120) |
| 2 | AAI ATC 14 Jul 2025, Shift 2 (Recreated, Unofficial) | aai-je-atc-pyq-2025-07-14-s2 | 120 | PYQ 14 Jul 2025, Shift 2 (recreated, unofficial) | live (120) |
| 3 | AAI ATC 27 Dec 2023, Shift 1 (Recreated, Unofficial) | aai-je-atc-pyq-2023-12-27-s1 | 120 | PYQ 27 Dec 2023, Shift 1 (recreated, unofficial) | live (120) |
| 4 | AAI ATC 27 Dec 2023, Shift 2 (Recreated, Unofficial) | aai-je-atc-pyq-2023-12-27-s2 | 120 | PYQ 27 Dec 2023, Shift 2 (recreated, unofficial) | live (120) |
| 5 | AAI ATC 27 Dec 2023, Shift 3 (Recreated, Unofficial) | aai-je-atc-pyq-2023-12-27-s3 | 120 | PYQ 27 Dec 2023, Shift 3 (recreated, unofficial) | live (120) |
| 6 | AAI ATC 21 Feb 2023, Shift 1 (Recreated, Unofficial) | aai-je-atc-pyq-2023-02-21-s1 | 120 | PYQ 21 Feb 2023, Shift 1 (recreated, unofficial) | live (120) |
| 7 | AAI ATC 21 Feb 2023, Shift 2 (Recreated, Unofficial) | aai-je-atc-pyq-2023-02-21-s2 | 120 | PYQ 21 Feb 2023, Shift 2 (recreated, unofficial) | live (120) |
| 8 | AAI ATC 27 Jul 2022, Shift 1 (Recreated, Unofficial) | aai-je-atc-pyq-2022-07-27-s1 | 120 | PYQ 27 Jul 2022, Shift 1 (recreated, unofficial) | live (120) |
| 9 | AAI ATC 27 Jul 2022, Shift 2 (Recreated, Unofficial) | aai-je-atc-pyq-2022-07-27-s2 | 120 | PYQ 27 Jul 2022, Shift 2 (recreated, unofficial) | live (120) |
| 10 | AAI ATC 27 Jul 2022, Shift 3 (Recreated, Unofficial) | aai-je-atc-pyq-2022-07-27-s3 | 120 | PYQ 27 Jul 2022, Shift 3 (recreated, unofficial) | live (120) |
| 11 | AAI ATC 25 Mar 2021, Shift 1 (Recreated, Unofficial) | aai-je-atc-pyq-2021-03-25-s1 | 120 | PYQ 25 Mar 2021, Shift 1 (recreated, unofficial) | dropped (was 32) |
| 12 | AAI ATC 25 Mar 2021, Shift 2 (Recreated, Unofficial) | aai-je-atc-pyq-2021-03-25-s2 | 120 | PYQ 25 Mar 2021, Shift 2 (recreated, unofficial) | dropped (was 47) |
| 13 | AAI ATC 25 Mar 2021, Shift 3 (Recreated, Unofficial) | aai-je-atc-pyq-2021-03-25-s3 | 120 | PYQ 25 Mar 2021, Shift 3 (recreated, unofficial) | dropped (never built) |
| 14 | AAI ATC 2025 Pattern Paper | aai-je-atc-pattern-2025 | 120 | 2025 pattern (not a PYQ) | - |
| 15 | AAI ATC Dec 2023 Pattern Paper | aai-je-atc-pattern-2023-dec | 120 | Dec 2023 pattern (not a PYQ) | - |
| 16 | AAI ATC Feb 2023 Pattern Paper | aai-je-atc-pattern-2023-feb | 120 | Feb 2023 pattern (not a PYQ) | - |
| 17 | AAI ATC 2022 Pattern Paper | aai-je-atc-pattern-2022 | 120 | 2022 pattern (not a PYQ) | - |
| 18 | AAI ATC 2021 Pattern Paper | aai-je-atc-pattern-2021 | 120 | 2021 pattern (not a PYQ) | - |

Rows 11-13 are `dropped` on the owner's instruction (2026-12-29), and their Supabase rows are gone:
`aai-je-atc-pyq-2021-03-25-s1` (was 32 of 120) and `aai-je-atc-pyq-2021-03-25-s2` (was 47 of 120) were deleted, and
`aai-je-atc-pyq-2021-03-25-s3` never had a row to delete because no usable source exists — the 244 KB
`AAI-ATC-2021-Shift3.pdf` is the Shift 2 paper resaved (same question IDs, same participant header), and the 4.47 MB
Career Wave scan returns only its own watermarks even through Drive OCR (`docs/AAI-ATC-PYQ-PLAN.md` §1.0bb, §1.0bc). The
2021 cycle is closed; do not rebuild these rows from the copies in Drive.

## Section sets

| # | Product | slug | Q | label | status |
|---|---|---|---|---|---|
| 1 | AAI ATC Part A — 60 Question PYQ Set | aai-je-atc-part-a-60 | 60 | pattern-based until a source paper is read | - |
| 2 | AAI ATC Part B — 60 Question PYQ Set | aai-je-atc-part-b-60 | 60 | pattern-based until a source paper is read | - |
| 3 | AAI ATC English — 20 Question PYQ Set | aai-je-atc-english-20 | 20 | pattern-based until a source paper is read | - |
| 4 | AAI ATC Reasoning — 15 Question PYQ Set | aai-je-atc-reasoning-15 | 15 | pattern-based until a source paper is read | - |
| 5 | AAI ATC Numerical Ability — 15 Question PYQ Set | aai-je-atc-quant-15 | 15 | pattern-based until a source paper is read | - |
| 6 | AAI ATC GK — 10 Question PYQ Set | aai-je-atc-gk-10 | 10 | pattern-based until a source paper is read | - |
| 7 | AAI ATC Physics — 30 Question PYQ Set | aai-je-atc-physics-30 | 30 | pattern-based until a source paper is read | - |
| 8 | AAI ATC Mathematics — 30 Question PYQ Set | aai-je-atc-maths-30 | 30 | pattern-based until a source paper is read | - |
| 9 | AAI ATC Figure Reasoning — 20 Question Set (own figures) | aai-je-atc-figure-reasoning-20 | 20 | Pattern 2025 — figures drawn by us (not a PYQ) | - |

## Chapter banks (tier A and B)

| # | Product | slug | Q | label | status |
|---|---|---|---|---|---|
| 1 | AAI ATC English — Vocabulary Synonyms Antonyms Idioms Bank | aai-je-atc-bank-vocabulary-synonyms-antonyms-idioms | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 2 | AAI ATC English — Error Detection Sentence Improvement Bank | aai-je-atc-bank-error-detection-sentence-improvement | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 3 | AAI ATC Reasoning — Alphanumeric and Number Series Bank | aai-je-atc-bank-alphanumeric-and-number-series | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 4 | AAI ATC Maths — Trigonometric Functions Bank | aai-je-atc-bank-trigonometric-functions | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 5 | AAI ATC Maths — Three Dimensional Geometry Bank | aai-je-atc-bank-three-dimensional-geometry | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 6 | AAI ATC Physics — Electromagnetic Waves Bank | aai-je-atc-bank-electromagnetic-waves | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 7 | AAI ATC Quant — Number System and Simplification Bank | aai-je-atc-bank-number-system-and-simplification | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 8 | AAI ATC Maths — Probability Bank | aai-je-atc-bank-probability | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 9 | AAI ATC English — Grammar Tenses Articles and Prepositions Bank | aai-je-atc-bank-grammar-tenses-articles-and-prepositions | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 10 | AAI ATC Physics — Ray Optics Optical Instruments Bank | aai-je-atc-bank-ray-optics-optical-instruments | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 11 | AAI ATC Maths — Relations and Functions Bank | aai-je-atc-bank-relations-and-functions | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 12 | AAI ATC Maths — Vector Algebra Bank | aai-je-atc-bank-vector-algebra | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 13 | AAI ATC Physics — Current Electricity Bank | aai-je-atc-bank-current-electricity | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 14 | AAI ATC Reasoning — Seating Arrangement and Puzzles Bank | aai-je-atc-bank-seating-arrangement-and-puzzles | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 15 | AAI ATC Physics — Laws of Motion Bank | aai-je-atc-bank-laws-of-motion | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 16 | AAI ATC English — Reading Comprehension Cloze Test Bank | aai-je-atc-bank-reading-comprehension-cloze-test | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 17 | AAI ATC GK — Static Gk Bank | aai-je-atc-bank-static-gk | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 18 | AAI ATC Physics — Electric Charges and Fields Bank | aai-je-atc-bank-electric-charges-and-fields | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 19 | AAI ATC GK — Indian History Bank | aai-je-atc-bank-indian-history | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 20 | AAI ATC Quant — Profit Loss and Discount Bank | aai-je-atc-bank-profit-loss-and-discount | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 21 | AAI ATC Physics — Atoms Bank | aai-je-atc-bank-atoms | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 22 | AAI ATC Physics — Semiconductor Electronics Bank | aai-je-atc-bank-semiconductor-electronics | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 23 | AAI ATC Maths — Limits and Derivatives Bank | aai-je-atc-bank-limits-and-derivatives | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 24 | AAI ATC English — One Word Substitution and Spellings Bank | aai-je-atc-bank-one-word-substitution-and-spellings | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 25 | AAI ATC English — Para Jumbles Sentence Rearrangement Bank | aai-je-atc-bank-para-jumbles-sentence-rearrangement | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 26 | AAI ATC Maths — Permutations and Combinations Bank | aai-je-atc-bank-permutations-and-combinations | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 27 | AAI ATC Reasoning — Analogy and Classification Bank | aai-je-atc-bank-analogy-and-classification | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 28 | AAI ATC Physics — Moving Charges and Magnetism Bank | aai-je-atc-bank-moving-charges-and-magnetism | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 29 | AAI ATC Quant — Ratio Proportion and Partnership Bank | aai-je-atc-bank-ratio-proportion-and-partnership | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 30 | AAI ATC Reasoning — Coding Decoding Bank | aai-je-atc-bank-coding-decoding | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 31 | AAI ATC Maths — Determinants Bank | aai-je-atc-bank-determinants | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 32 | AAI ATC Quant — Area and Volume Mensuration Bank | aai-je-atc-bank-area-and-volume-mensuration | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 33 | AAI ATC GK — Geography Bank | aai-je-atc-bank-geography | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 34 | AAI ATC Maths — Integrals Indefinite and Definite Bank | aai-je-atc-bank-integrals-indefinite-and-definite | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 35 | AAI ATC Quant — Simple and Compound Interest Bank | aai-je-atc-bank-simple-and-compound-interest | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 36 | AAI ATC Physics — Alternating Current Bank | aai-je-atc-bank-alternating-current | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 37 | AAI ATC GK — Indian Polity Bank | aai-je-atc-bank-indian-polity | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 38 | AAI ATC Quant — Time Speed and Distance Bank | aai-je-atc-bank-time-speed-and-distance | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 39 | AAI ATC Physics — Motion in a Plane Bank | aai-je-atc-bank-motion-in-a-plane | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 40 | AAI ATC Physics — Nuclei Bank | aai-je-atc-bank-nuclei | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 41 | AAI ATC Maths — Sequence and Series Bank | aai-je-atc-bank-sequence-and-series | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 42 | AAI ATC Quant — Time and Work Pipes Cisterns Bank | aai-je-atc-bank-time-and-work-pipes-cisterns | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 43 | AAI ATC English — Active Passive Direct Indirect Bank | aai-je-atc-bank-active-passive-direct-indirect | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 44 | AAI ATC GK — Economy Bank | aai-je-atc-bank-economy | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 45 | AAI ATC Reasoning — Mathematical Operations Bank | aai-je-atc-bank-mathematical-operations | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 46 | AAI ATC Physics — Motion in a Straight Line Bank | aai-je-atc-bank-motion-in-a-straight-line | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 47 | AAI ATC Quant — Average Bank | aai-je-atc-bank-average | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 48 | AAI ATC Physics — Electric Potential and Capacitance Bank | aai-je-atc-bank-electric-potential-and-capacitance | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 49 | AAI ATC GK — General Science Bank | aai-je-atc-bank-general-science | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 50 | AAI ATC Physics — Mechanical Properties of Fluids Bank | aai-je-atc-bank-mechanical-properties-of-fluids | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 51 | AAI ATC Physics — Units and Measurements Bank | aai-je-atc-bank-units-and-measurements | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 52 | AAI ATC Reasoning — Blood Relations Bank | aai-je-atc-bank-blood-relations | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 53 | AAI ATC Quant — Percentage Bank | aai-je-atc-bank-percentage | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 54 | AAI ATC GK — Current Affairs Bank | aai-je-atc-bank-current-affairs | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 55 | AAI ATC Maths — Complex Numbers and Quadratics Bank | aai-je-atc-bank-complex-numbers-and-quadratics | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 56 | AAI ATC Physics — Electromagnetic Induction Bank | aai-je-atc-bank-electromagnetic-induction | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 57 | AAI ATC Maths — Matrices Bank | aai-je-atc-bank-matrices | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 58 | AAI ATC Maths — Sets Bank | aai-je-atc-bank-sets | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 59 | AAI ATC Reasoning — Syllogism Bank | aai-je-atc-bank-syllogism | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 60 | AAI ATC Physics — Work Energy and Power Bank | aai-je-atc-bank-work-energy-and-power | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 61 | AAI ATC Maths — Straight Lines Bank | aai-je-atc-bank-straight-lines | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 62 | AAI ATC Maths — Linear Inequalities Bank | aai-je-atc-bank-linear-inequalities | 20 | topic bank: sourced items where a paper is readable, else pattern | - |
| 63 | AAI ATC Maths — Linear Programming Bank | aai-je-atc-bank-linear-programming | 20 | topic bank: sourced items where a paper is readable, else pattern | - |

## Rules that keep this table honest

- A `draft` row must have passed `check-pyq.mjs` with PROBLEMS empty, and `sql/verify.sql` with `problems` null.
- A pattern product never claims a PYQ; a sourced product carries the paper's source id on every item.
- A recreated paper may land short of 120: the dropped items (figure-only or broken) are listed in the handover, and the row shows the real count.
- A recreated paper carries no figures: the copies show them as placeholders, so the original picture cannot be redrawn. Figures live only in the figure set, drawn by us as inline SVG.
- A GK item that depends on a date carries its year in the stem; a fact that changed since the paper is dropped, not silently updated.
- Every row stays `is_published = false` until the owner publishes it; then, and only then, `live`. On 2026-12-29 the
  owner published the 10 completed papers directly, so no `draft` row is left in the AAI ATC catalog.
- Dated GK facts are re-checked in the week before the exam; every edit on a published row raises `version`.
