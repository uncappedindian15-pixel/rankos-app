# TYPE PROMPT: Full mock (100 questions, 120 minutes, +4 / −1)

## Blueprint
- Four sections of 25, in order: English, Reasoning & Numerical Ability, General Science & Mathematical Aptitude,
  General Knowledge.
- Difficulty per section: 9 Easy, 12 Moderate, 4 Hard.
- Chapter weight follows `docs/ICG-BLUEPRINT.md`:
  - English: 7 synonyms/antonyms, 5 idioms, 5 cloze, 3 comprehension, 2 one-word, 3 grammar/voice/narration/punctuation.
  - Reasoning & Numerical: 6 reasoning, 4 percentage and ratio/average, 3 time and work, 3 speed/boats/trains,
    2 interest, 3 number system, 2 mensuration, 2 spelling/analogy.
  - Science & Maths: 6 physics, 4 chemistry, 5 biology and health, 2 computer and universe, 8 maths aptitude.
  - GK: 4 history, 3 geography and environment, 3 polity and economy, 3 defence and Coast Guard, 3 sports and
    awards, 4 current affairs, 5 culture, symbols, books, science-tech, neighbours.

## Rules
- All new questions: nothing copied from chapter sets or earlier mocks, no repeated fact.
- Build one section at a time, verify it fully (core section 6), save, then start the next.
- A mock is uploaded only when all 100 pass. Never upload a partial mock.
- Answer letters balanced per section (5-8 each), max 2 in a row.

## Output
Same question object as `chapter-set.md`; ids `icg-mock<n>-q001` … `q100`; 100 objects in paper order.
Test row: title `ICG CGCAT Full Mock <n>`, slug `icg-cgcat-full-mock-<n>`, 120 minutes, marks +4 / −1,
`sections_meta` with the four sections, `is_published = false`. Before the first mock, check how the app reads
`sections_meta`, the test type/category and marks from a mock row (`src/`), and match it.
