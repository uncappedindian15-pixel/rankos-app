# TYPE PROMPTS: AFCAT values

Quality, solution and verification rules come from `content-engine/core.md`. The ICG files in
`content-engine/types/` have ICG names, marks and slugs, so use the values here.

## 1. Chapter set (20 questions, 24 minutes, +3 / −1)

Private plan first, 20 rows: sub-type from the card, difficulty, answer letter, planned traps.

- 7 Easy, 10 Moderate, 3 Hard, roughly easy to hard. Stored values: `Easy`, `Moderate`, `Hard`.
- The card decides how many questions each sub-type gets (this replaces core's "at most 2 of one sub-type").
  Inside a sub-type change what is asked, not only the numbers or names.
- Answer letters: use the string printed by `afcat-next.mjs` (5 each, never 3 the same in a row).
- Current generation phase: 2 sets per chapter — Set 1 Foundation and Set 2 Exam Level. Sets 3 Speed & Application
  and Set 4 Trap & Concept Check are temporarily deferred; existing Set 3-4 content is preserved and is not regenerated.
- Set 1 and Set 2 keep the same 7/10/3 mix. If Sets 3-4 are re-enabled later, each later set asks other sub-types,
  never more obscure facts, and repeats no fact, word, passage, figure or number pattern of the earlier sets.
- Every stem is unique. For odd-one-out, analogy and similar types, put the words or terms in the stem.
- Write Q1-10 and check them fully, then Q11-20, then compare the halves.

```json
{
  "id": "afcat-<chapter-slug>-s<set>-q01",
  "pyq_tag": "Practice",
  "subject": "<exact registry subject>",
  "difficulty": "Easy | Moderate | Hard",
  "question": { "en": "...", "hi": "<same English>" },
  "options": { "en": ["", "", "", ""], "hi": ["<same English>"] },
  "correct_index": 0,
  "solution": {
    "short_trick": { "en": "...", "hi": "..." },
    "detailed": { "en": "...", "hi": "..." },
    "exam_trap": { "en": "...", "hi": "..." }
  }
}
```

Test row: slug `afcat-<chapter-slug>-set-<n>`, title `<Chapter> — Set <n>`, `block_number` = the set number
(the app places a set by this field, so Set 2 must have 2, Set 3 must have 3), `content_type` = `block`, `is_published = false`.

### Figure questions
The app shows one picture per question (`image_url`) under the stem; options are text only. So draw the question
figure and the four option figures in one picture, with A-D written inside it, and use options like `Figure A`.
- Self-drawn SVG as a data URI, white background, readable at 240 px height, no copied artwork.
- Generate it from code so the rule (rotation, count, fold) is applied exactly; render and look at it before upload.
- The solution must work without the picture: describe the change in words.

## 2. Full mock (100 questions, 120 minutes, +3 / −1)

| Section | Questions | Mix, from the 2026 papers |
|---|---|---|
| English | 30 | 4 sentence completion, 4 one-word, 3 comprehension, 3 cloze, 3 idioms, 3 PQRS, 3 error, 2 antonym, 1 synonym, 2 transformation, 1 homonym, 1 analogy |
| General Awareness | 25 | 5 defence, 3 sports/awards/books, 3 current affairs, 2 history, 2 geography, 2 organisations, 2 science-tech, 2 biology/environment, 1 economy, 1 polity, 1 art, 1 physics/chemistry |
| Numerical | 20 | 5 HCF-LCM, roots, simplification; 3 percentage/P&L; 3 speed/work; 2 ratio/average; 2 mensuration; 2 probability/statistics; 1 mixture; 1 interest; 1 heights |
| Reasoning | 25 | 2 each dice, blood relation, direction, Venn, coding, letter cluster, symbol operation; 1 each clock, calendar, ranking, word analogy, odd word, number in figure, letters in figure, figure series, figure completion, odd figure, dot |

- All questions new: nothing copied from sets or earlier mocks. 10 dated General Awareness questions per mock.
- Build and verify one section at a time. Upload only when all 100 pass.
- Slug `afcat-full-mock-<n>`, ids `afcat-mock<n>-q001`, `content_type` = `mock_full`, `is_published = false`.
  Before the first mock, check how the app reads `sections_meta` and match it.

## 3. PYQ
- Real AFCAT papers are shown only to candidates in their login. Public copies are recreated or memory-based and
  their right to be reused is not clear. So no paper text is uploaded or committed: analyse the pattern, write fresh.
- A pattern-based paper is titled `AFCAT 2026 Pattern Practice <n>`, uses the mock rules, and is not called a PYQ.
- `pyq_full` / `pyq_subject` rows are made only if the owner supplies a source we may reuse. The label then states
  the source: `Official Model Paper (not a PYQ)` or `Memory-based <session> (unofficial)`.

## 4. Short notes
Structure and Hindi rules: `content-engine/types/short-notes.md`. AFCAT values: slug `afcat-<chapter-slug>-notes`,
`exam_id` = `afcat`, `is_published = false` set explicitly (the column default is true). English chapters keep words
and examples in English. General Awareness notes show "as of <month year>" on every line that can change.

## 5. Flashcards
Structure: `content-engine/types/flashcards.md` (25 cards). AFCAT values: slug `afcat-<chapter-slug>-cards`,
`exam_id` = `afcat`, `is_published = false` set explicitly, category `vocab` (English), `formula` (Numerical),
`gk` (the rest).
