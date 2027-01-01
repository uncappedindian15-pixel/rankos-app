# SUBJECT PROMPT: General Intelligence / Reasoning (Part A) — AAI JE (ATC)

15 of 120 questions in every shift. Bilingual: a real Hindi stem and options. Speed section: 30-45 seconds an item.

What 195 questions in 2021-2025 show:

- Alphanumeric / number series 40, seating and puzzles 29, analogy/classification 22, coding-decoding 20,
  mathematical operations 15, blood relations 13, syllogism 11, distance and directions 7, order and ranking 6,
  statement and conclusions 6, approximation 4, "miscellaneous" 22 (composition not published).
- **No long puzzle.** The corpus puzzle is a 4-5 person linear or circular arrangement with 3-4 clues, not a 7-person floor puzzle.
- Non-verbal items appear only inside "miscellaneous"; we do not invent heavy figure work here. The app also carries the
  AFCAT military-aptitude figure chapters — but AAI reasoning items stay verbal/numeric.
- Non-attributable 26 questions (miscellaneous 22 + approximation 4) earn no slots. Do not guess their chapter.

How to write:

1. Series: exactly one rule that a student can name in a line (`+3, ×2, +5, ×3`), or a two-step alternating rule. Never three
   interleaved sequences.
2. Puzzle: 4-5 people, one attribute (floor/row/circle), 3-4 clues, unique solution. Check the solution by code/enumeration.
3. Coding-decoding: letter shift, reverse-alphabet, or number-letter mapping — one consistent rule.
4. Blood relations: 3-4 people, one relationship question; draw the tree in `detailed`.
5. Syllogism: two or three statements, conclusions with the standard "follows / does not follow" wording; no either-or unless
   it is the only reading.
6. Mathematical operations: sign interchange and BODMAS — one clean value, four numeric options.
7. Directions/ranking: short, with one turn sequence, and an unambiguous final answer.
8. Every item is solvable in 45 seconds. If your own solution needs a table of 6 rows, it is off-pattern.

## Mock chapter sets (Phase 2)

Each chapter here gets **80 questions = 4 sets x 20**, new items only (no PYQ repeat), pattern-based at
10+2 NCERT Class XI-XII level (no B.Sc. depth). Two sets (40 Q) are written per batch.
Mock items carry the label `Mock — <chapter> set N`, never a PYQ tag, never a source. Coverage rule:
every concept of the chapter must appear across the 80 questions of its four sets.

Answer letters are printed by `node content-engine/aatc-mock.mjs <slug>` and must be copied exactly.
The full mock prompt, concept checklists and this subject's must-know sheet live in
`content-engine/aatc/mock-subjects/reasoning.md`; type rules in `content-engine/aatc/types/mock.md`.

| Chapter | mock sets | tier |
|---|---|---|
| alphanumeric and number series | 4 | A |
| alphanumeric and number series | 4 | A |
| alphanumeric and number series | 4 | A |
| alphanumeric and number series | 4 | A |
| seating arrangement and puzzles | 4 | A |
| seating arrangement and puzzles | 4 | A |
| seating arrangement and puzzles | 4 | A |
| seating arrangement and puzzles | 4 | A |
| mathematical operations | 4 | B |
| mathematical operations | 4 | B |
| mathematical operations | 4 | B |
| mathematical operations | 4 | B |
| coding decoding | 4 | B |
| coding decoding | 4 | B |
| coding decoding | 4 | B |
| coding decoding | 4 | B |
| analogy and classification | 4 | B |
| analogy and classification | 4 | B |
| analogy and classification | 4 | B |
| analogy and classification | 4 | B |
| blood relations | 4 | B |
| blood relations | 4 | B |
| blood relations | 4 | B |
| blood relations | 4 | B |
| syllogism | 4 | B |
| syllogism | 4 | B |
| syllogism | 4 | B |
| syllogism | 4 | B |
| order and ranking | 4 | C |
| order and ranking | 4 | C |
| order and ranking | 4 | C |
| order and ranking | 4 | C |
| distance and directions | 4 | C |
| distance and directions | 4 | C |
| distance and directions | 4 | C |
| distance and directions | 4 | C |
| statement conclusions non verbal | 4 | C |
| statement conclusions non verbal | 4 | C |
| statement conclusions non verbal | 4 | C |
| statement conclusions non verbal | 4 | C |
| clocks and calendars | 4 | S |
| clocks and calendars | 4 | S |
| clocks and calendars | 4 | S |
| clocks and calendars | 4 | S |
| venn diagrams | 4 | S |
| venn diagrams | 4 | S |
| venn diagrams | 4 | S |
| venn diagrams | 4 | S |

## Chapter cards

| slug | tier | what AAI asks | usual trap |
|---|---|---|---|
| alphanumeric-and-number-series | A | missing/wrong number in a series, letter series with a fixed skip, mixed letter-number sequence | two rules taken for one; answering the "wrong number" with the missing-number logic |
| seating-arrangement-and-puzzles | A | 4-5 people linear/circular with 3-4 clues, floor or box arrangement | clue read as "immediately" when it says "somewhere"; circular left/right assumed clockwise |
| analogy-and-classification | B | word analogy (worker-tool, part-whole), number analogy, odd one out by shared property | analogy relation reversed; odd-one-out by a property true of two options |
| coding-decoding | B | letter shift (±1 to ±3), reverse alphabet, word-to-number code, sentence code | using the shift on one letter only; ignoring repeated letters |
| mathematical-operations | B | sign interchange then BODMAS, balancing an equation, missing operator | BODMAS ignored after interchange; division treated as commutative |
| blood-relations | B | pointing to a person, coded relations (A+B means …), grandfather/uncle chain | gender not deducible from the name; "brother of my father's son" |
| syllogism | B | two statements with 2-3 conclusions, "only a few" style wording | "some A are B" taken to imply "some B are A" wrongly in edge cases; either-or not considered |
| distance-and-directions | C | 3-4 turns, final direction, shortest distance by Pythagoras, shadow direction | left/right after a U-turn; net displacement treated as total path |
| order-and-ranking | C | position from left/right, total people, interchanging positions | "between" counted as positions not gaps |
| statement-conclusions-non-verbal | C | statement with a conclusion, assumption style, simple Venn-based deduction | conclusion stronger than the statement; outside knowledge used |
| clocks-and-calendars | S | clock angle at a given time, odd days, day of week | hour hand frozen at 12; odd days counted as days |
| venn-diagrams | S | relationship between three sets, count from a diagram, "which diagram fits" | overlapping region counted twice |

Tiers from `evidence.json`. Clocks/calendars and Venn sit in the source's "miscellaneous" bucket with no counted row, so they
have 0 pattern slots and get bank items only; if a paper later shows them, the count goes into `evidence.json` first.

