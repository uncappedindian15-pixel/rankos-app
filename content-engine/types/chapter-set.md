# TYPE PROMPT: Chapter test set (20 questions)

## Blueprint before writing
Make a private 20-row table first: sub-type (from the chapter card), difficulty, answer letter, planned traps.
Only then write questions.

- Difficulty: 7 Easy, 10 Moderate, 3 Hard. Order: roughly easy → hard, with no long run of one sub-type.
- Set 2 is harder in sub-types, not in obscurity: follow its own card and repeat nothing from Set 1.
- Answer letters: A, B, C, D each 4-6 times; never more than 2 in a row; no visible cycle.
- Read the stems already live for this chapter first; no repeated fact, word, passage or number pattern.

## Batches
Write Q1-10, run all checks of core section 6, then Q11-20 and check again, then compare the halves
(core section 7).

## Output: `content-engine/output/<slug>-set-<1|2>.json`
A JSON array of 20 objects:
```json
{
  "id": "icg-<short>-s<set>-q01",
  "subject": "<exact subject name from the registry>",
  "question": { "en": "...", "hi": "..." },
  "options": { "en": ["..","..","..",".."], "hi": ["..","..","..",".."] },
  "correct": 0,
  "difficulty": "Easy | Moderate | Hard",
  "explanation": {
    "short_trick": { "en": "...", "hi": "..." },
    "detailed": { "en": "...", "hi": "..." },
    "exam_trap": { "en": "...", "hi": "..." }
  }
}
```
`correct` is the 0-based index. `<short>` = chapter initials (e.g. `syn` → `icg-syn-s1-q01`), unique across the bank.
Maths may use `$...$`. Upload with `content-engine/sql/insert.sql`, then run `verify.sql`.
Always `is_published = false`: the owner publishes.
