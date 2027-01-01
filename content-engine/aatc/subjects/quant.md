# SUBJECT PROMPT: General Aptitude / Numerical Ability (Part A) — AAI JE (ATC)

15 of 120 questions in every shift. 10th-level arithmetic, one or two steps, clean numbers, mental-maths friendly.
Bilingual stems. Target 50-60 seconds an item.

What 195 questions in 2021-2025 show:

- Number system 36, profit and loss 26, ratio and proportion 21, area and volume 19, simple and compound interest 19,
  time-speed-distance 17, time and work 16, average 14, percentage 13, data interpretation 8, "other aptitude" 6.
- Students are expected to do these **without a calculator**: percentages of round numbers, 2-step ratios, single-figure areas.
- Data interpretation is small (8 in 13 shifts) and is a 4-5 row table or a simple bar chart, not a 3-chart caselet.
- Everything here is Part A maths; the harder 10+2 maths lives in Part B and must not leak into this section.

How to write:

1. Numbers chosen so one line solves it: `₹800` at `12.5%`, `4:5` ratios, `360 km` at `60 km/h`.
2. Ask one thing only; no combined "find the new profit percentage of the reduced quantity".
3. Compute in code; put the one-line trick in `short_trick` (percentage to fraction, unitary method).
4. Distractors are the three real slips: wrong base for percentage, adding rates instead of compounding, using `SP` for `CP`.
5. DI: one table with 4-5 rows, one combined column, and 1-3 sub-questions at most. Sub-questions are separate slots only if
   the product size allows; otherwise one DI item per slot.
6. No `$` in this section; rupees in the stem as `₹`.

## Mock chapter sets (Phase 2)

Each chapter here gets **80 questions = 4 sets x 20**, new items only (no PYQ repeat), pattern-based at
10+2 NCERT Class XI-XII level (no B.Sc. depth). Two sets (40 Q) are written per batch.
Mock items carry the label `Mock — <chapter> set N`, never a PYQ tag, never a source. Coverage rule:
every concept of the chapter must appear across the 80 questions of its four sets.

Answer letters are printed by `node content-engine/aatc-mock.mjs <slug>` and must be copied exactly.
The full mock prompt, concept checklists and this subject's must-know sheet live in
`content-engine/aatc/mock-subjects/quant.md`; type rules in `content-engine/aatc/types/mock.md`.

| Chapter | mock sets | tier |
|---|---|---|
| profit loss and discount | 4 | A |
| profit loss and discount | 4 | A |
| profit loss and discount | 4 | A |
| profit loss and discount | 4 | A |
| number system and simplification | 4 | A |
| number system and simplification | 4 | A |
| number system and simplification | 4 | A |
| number system and simplification | 4 | A |
| area and volume mensuration | 4 | B |
| area and volume mensuration | 4 | B |
| area and volume mensuration | 4 | B |
| area and volume mensuration | 4 | B |
| time speed and distance | 4 | B |
| time speed and distance | 4 | B |
| time speed and distance | 4 | B |
| time speed and distance | 4 | B |
| simple and compound interest | 4 | B |
| simple and compound interest | 4 | B |
| simple and compound interest | 4 | B |
| simple and compound interest | 4 | B |
| ratio proportion and partnership | 4 | B |
| ratio proportion and partnership | 4 | B |
| ratio proportion and partnership | 4 | B |
| ratio proportion and partnership | 4 | B |
| percentage | 4 | B |
| percentage | 4 | B |
| percentage | 4 | B |
| percentage | 4 | B |
| time and work pipes cisterns | 4 | B |
| time and work pipes cisterns | 4 | B |
| time and work pipes cisterns | 4 | B |
| time and work pipes cisterns | 4 | B |
| average | 4 | B |
| average | 4 | B |
| average | 4 | B |
| average | 4 | B |
| data interpretation | 4 | C |
| data interpretation | 4 | C |
| data interpretation | 4 | C |
| data interpretation | 4 | C |
| mixture and alligation | 4 | S |
| mixture and alligation | 4 | S |
| mixture and alligation | 4 | S |
| mixture and alligation | 4 | S |
| problems on ages | 4 | S |
| problems on ages | 4 | S |
| problems on ages | 4 | S |
| problems on ages | 4 | S |

## Chapter cards

| slug | tier | what AAI asks | usual trap |
|---|---|---|---|
| number-system-and-simplification | A | divisibility, unit digit, LCM/HCF of two numbers, surds and indices, BODMAS simplification | divisibility by 8 taken from last two digits; LCM taken as product |
| profit-loss-and-discount | A | CP-SP-profit%, marked price and successive discounts, dishonest shopkeeper | percentage taken on SP instead of CP; two discounts added |
| ratio-proportion-and-partnership | B | divide an amount in a ratio, combined ratio of three, partnership profit by capital×time | ratio inverted; time ignored in partnership |
| area-and-volume-mensuration | B | area/perimeter of rectangle, circle, triangle; volume and surface of cylinder, cone, sphere, cube | diameter used as radius; curved vs total surface area |
| simple-and-compound-interest | B | SI for a period, CI for 2-3 years, difference between CI and SI, half-yearly compounding | rate not halved for half-yearly; SI-CI difference formula used for 3 years |
| time-speed-and-distance | B | average speed for two legs, train crossing a pole/platform, boats with stream, relative speed | average speed taken as arithmetic mean; length of train ignored |
| time-and-work-pipes-cisterns | B | work in days with efficiencies, alternate-day work, pipes filling/emptying | times added instead of rates; leak rate sign |
| average | B | average of a set, replacement effect, inclusion of a new member, average of consecutive numbers | total not recomputed after replacement; counted numbers off by one |
| percentage | B | percentage of a number, successive percentage change, pass/fail or election based | base changes between two percentages; 20% rise then 20% fall not neutral |
| data-interpretation | C | one 4-5 row table: total, difference, ratio or percentage share | reading the wrong column; percentage of total vs percentage of row |
| mixture-and-alligation | S | alligation rule for two mixtures, replacement of part of a mixture | ratio taken as quantities; replacement applied to the whole |
| problems-on-ages | S | ratio of ages now and after n years, sum of ages | adding years to only one person |

Tiers from `evidence.json`. Mixture/alligation and ages are inside the source's "other aptitude" 6 (not attributable), so they
have 0 pattern slots and get bank items only. If a paper later shows them, the count goes into `evidence.json` first.

