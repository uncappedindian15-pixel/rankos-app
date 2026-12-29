# AAI JE (ATC): PYQ sources and plan

Researched 2026-12-29. Nothing here contains question text or answers (public repo).
Design: `content-engine/aatc/types/pyq.md`. Numbers: `content-engine/aatc/evidence.json`.
Tracker: `docs/AAI-ATC-PROGRESS.md`.

## 1. What actually exists

| Source | What it is | Readable by our tools | Use |
|---|---|---|---|
| AAI syllabus PDF, Advt. 02/2025/CHQ | official paper facts | **yes** | 120 Q / 120 marks / 120 min, Part A 20/15/15/10, Part B 60 combined, bilingual, no negative marking |
| AAI detailed advertisement 02/2025/CHQ | official eligibility + stages | not opened | eligibility and stages only; qualifying marks unverified |
| Career Wave analysis of "13 official response sheets", 1,560 questions | third-party tagging with per-topic counts | **yes** | the count base of the whole pipeline; claims 25 Mar 2021 S1-S3, 27 Jul 2022 S1-S3, 21 Feb 2023 S1-S2, 27 Dec 2023 S1-S3, 14 Jul 2025 S1-S2 |
| prepp.in, 14 Jul 2025 Shift 1 paper page | third-party paper page | **partly** | first 20 items only (English), paginated 4 × 5, **no answer key**, rest behind the site's test |
| adda247 / bankersadda / prashantchaturvedi / prepp listing pages | download listings | not opened | which cycles are claimed (2015, 2016, 2018, 2021, 2022, 2023, 2025). PDFs not read |
| AAI result / press-note PDFs | official notices | listing only | dates and stages, not questions |

Consequences, in plain words:

- **AAI does not publish an open paper archive.** Every public "AAI ATC PYQ PDF" is a re-upload. We do not have a full paper.
- The 2025 Shift 1 English section is visible in part, without a key. Our process solves blind anyway, so it *can* become
  `aai-je-atc-english-20` as a sourced set once the 20 items are read and cleaned — but nothing more from that page.
- The per-topic counts (13 shifts) are the strongest asset we have. They are good enough to build **pattern papers that are
  structurally identical to real shifts**, which is the exam-oriented core of this phase.

## 2. What can be written today, and what cannot

| Product | Status | Why |
|---|---|---|
| `aai-je-atc-pattern-2025`, `-2023-dec`, `-2023-feb`, `-2022`, `-2021` (120 Q each) | **writable now** | slot map from 13 shifts; labelled "pattern (not a PYQ)" |
| 8 section sets (Part A 60, Part B 60, English 20, Reasoning 15, Quant 15, GK 10, Physics 30, Maths 30) | **writable now** | same slot map, scaled; labelled pattern-based |
| 63 chapter banks, tier A and B (20 Q each) | **writable now** | chapter-level practice; sourced items used if a paper page is readable, else pattern |
| `aai-je-atc-pyq-2025-07-14-s1`, `-s2` (120 Q) | **blocked** | no readable 120-item paper. Must not be filled from memory |

## 3. Labels we are allowed to show

| Situation | `pyq_tag` per item | Row title |
|---|---|---|
| Item read from a paper copy, wording cleaned | `PYQ <date> S<n>` with `source` = the id in `evidence.json` | `AAI ATC <date> Shift <n> (Recreated, Unofficial)` |
| Item written by us on the slot map | `Pattern <cycle>` | `AAI ATC <cycle> Pattern Paper` |
| Bank item, chapter practice | `Practice — <tier> tier bank` | `AAI ATC <Subject> — <Chapter> Bank` |
| A single memory-based item with two independent reports | `PYQ memory-based <date> (unofficial)` | not before the exam cycle; never from one report |

`check-pyq.mjs` refuses a PYQ tag on a pattern product and refuses a sourced product item without a recorded source.

## 4. If the owner supplies a paper (the fastest upgrade)

1. Put the PDF/page path in chat; note the date, shift and where it came from.
2. Add it to `content-engine/aatc/evidence.json` → `sources` with `confidence` and `opened` = today. No text in the repo.
3. Read all 120 items. Keep numbering; fix typos, broken options and two-defensible-answer items; list every change in section 7 here.
4. Solve all 120 blind; compute every numerical in code. If our answer differs from a printed key, our working must win on a
   second method — and for a fact, on a source. Items that cannot be fixed to one answer are dropped and listed.
5. `node content-engine/aatc-next.mjs aai-je-atc-pyq-<date>-s<n>` → write, gate, insert, verify, `--mark draft`.
6. Title: `AAI ATC <date> Shift <n> (Recreated, Unofficial)`. Never "official paper".

## 5. Drop protocol (no silent losses)

For each product, keep a private drop list outside the repo: `Q<no>, why dropped` (`figure missing`, `no correct option`,
`outdated fact`, `cannot be fixed to one answer`). Report the count in the handover reply and, for a sourced paper, add the list
to section 7 of this file (numbers and reasons only, no question text).

## 6. What this phase deliberately does not do

- No "AAI ATC 2026 PYQ" — the cycle has not happened.
- No coaching PDF or paid test-series text, ever.
- No cut-off or qualifying-marks claim (unverified).
- No ATC chapter *sets* in the 94-chapter syllabus order; the app's ATC tab needs PYQ-shaped practice first, by the owner's
  instruction. Chapter sets can be a later phase if the owner asks.
- No app code change. The `PYQ` category, `pyq_full` and `pyq_subject` types already render in the app.

## 7. Change log of sourced wording (sourced products only)

_Empty. Nothing sourced has been written yet._

## 8. Open items

1. A readable paper (any shift) — unlocks the two recreated papers.
2. Whether the 2025 Shift 1 English 20 items may be used as a sourced 20-item set (they are readable, without a key).
   Default: yes, labelled `PYQ 14 Jul 2025 S1` with `source = prepp-2025-s1` — the owner can veto.
3. One free ATC PYQ product? All rows are paid by default.
4. Next notification: if the pattern changes, re-check `evidence.json` before writing. Nothing is written against a stale pattern.
