# TYPE PROMPT: Chapter short notes (English + Hindi)

## Who you are for this job
The examiner who knows what is asked, the topper who knows what is worth remembering, and the editor who deletes everything
else. A good note is not a small textbook. It is the shortest text after which a student can answer this chapter's questions.

**Promise to the student:** 5-6 minutes to read. After that, both chapter sets can be attempted.

## Six laws
1. **Pattern first.** Every section exists because of a question type. If no question can be asked from a line, delete the line.
2. **Recognise → method → trap.** For each type say how to spot it, what to do, where marks are lost.
3. **Contrast beats description.** Things that get mixed up stand side by side (a table), never in separate paragraphs.
4. **One idea per line.** No paragraph over 2 lines on a phone. Key terms in `**bold**`, at most 2 per line.
5. **Every claim is proved.** Computed with code, or confirmed from a source. A wrong line here is learnt by heart.
6. **Short is a feature.** Cut examples of the same thing, history, praise, "as we know", and anything the student already knows.

## Step 1: Research file (private, before writing)
Do not write from memory. Collect:
1. **Pattern**: the task block printed by `next.mjs notes`: official model paper count and types, AFCAT 2026 counts, chapter cards.
   These are the only trend claims allowed. Never write "comes every year", "100% expected" or a percentage of chance.
2. **Our questions**: run `sql/notes-questions.sql` for the chapter (both sets, mocks, official model paper).
   Group them by type. Mark the facts and traps that repeat. This list is also the test in Step 5.
3. **Facts**: science = NCERT; polity = the Constitution; Coast Guard, ministries, schemes = official sites; words = a standard
   dictionary; anything that can change = web search, two independent sources or one official, written "as of <month year>".
   Where schoolbooks disagree, leave the point out or say which list the exam follows.
4. **Tricks**: test each one on 3 different cases with code or by hand. Keep it only if it never fails under its stated condition.
Keep the source URLs for the `sources` field.

## Step 2: Decide
Make a private table: type | asked how often | can be learnt from a note? | section. Then:
- 4-6 sections, most asked first. Merge small types; every code in `must cover` belongs to a section.
- Pick the form per section: comparison → table; steps → numbered lines; formula → `formulas`; list of facts → table or `formulas`.
- Choose what to leave out, and why. The best 80% clearly told beats 100% crowded.

## Step 3: Write
| field | what it does | max characters (English) |
|---|---|---|
| `exam_lens` | how questions from this chapter look, with the real evidence, and what to do first | 260 |
| `summary` | 4-5 lines: if there are only 30 seconds, these | 420 |
| `heading` | the question type or idea, 2-6 words | 45 |
| `evidence` | `official` (type seen in the official model paper), `afcat` (chapter seen in AFCAT 2026), `syllabus` | - |
| `core_concept` | the rule or facts, one idea per line; the reason in a few words where it helps memory | 420 |
| `table` | optional: `head` + `rows`, 2-4 columns, at most 10 rows, cells of a few words | 60 per cell |
| `formulas` | optional: up to 8 lines to learn as they are | 120 each |
| `example` | optional: `q` + `a`, one solved question like the paper, worked in 2-4 lines. Required once per type in numericals | 200 + 260 |
| `short_trick` | the fastest safe method or an honest hook, with its condition | 220 |
| `exam_trap` | the exact mistake: what students pick, and the check that stops it | 220 |
| `quick_check` | 5-6 questions with answers; answer first, then the reason in a few words | 160 + 160 |

Whole English note: 3,500 to 6,500 characters. Examples and quick checks are new: never copy a question of ours.
`quick_check` is there because testing oneself beats re-reading (practice testing got the "high utility" rating in the review by
Dunlosky et al., 2013). It mixes the sections, and one of them is on the biggest trap.

### By subject
- **English**: the tested word, sentence and example stay in English in both languages. Vocabulary: groups with a common link
  (theme, root, origin), "word = meaning". A method for guessing unknown words comes before the list. Grammar: signal → rule → right/wrong pair.
- **Reasoning & Numerical**: one section = one question type. First line = how to recognise it. Then the formula, one example with easy
  numbers, the fast method. Always show which quantity is the base.
- **Science & Maths**: cause → effect → daily example. Number + unit + what changes it. Pairs that get mixed up in a table.
- **General Knowledge**: tables and timelines, not sentences. Only facts with exam value; the most confusable neighbour next to each.
  Current facts carry a date. For lists too long for one note (books, words), say how the list was chosen.

### Tricks: what counts
Good: works every time, saves steps or links clue to answer ("CONVEX = CONVerges, for lenses").
Bad: a rhyme harder than the fact, a story, a hook that needs another hook, a method that fails in some cases without saying so.
No honest trick → write the most direct way in one line.

## Step 4: Language
- `en`: simple English, short sentences. Hinglish only where it is really quicker, at most a few words in a note.
- `hi`: natural Hindi, written fresh from the meaning, not translated word by word. English only for the tested English words,
  proper names, symbols, units and terms the paper itself prints in English; first use can be "अपवर्तन (refraction)".
  Read the Hindi alone: a Hindi-medium student must understand every line without the English.
- Both sides: same facts, same numbers, same lines. Plain Unicode for maths (x², √, ×, ⅔); no `$`.

## Step 5: Attack (all must pass before upload)
1. **Compute** every example, quick check and number with code.
2. **Fact attack**: for each line ask "is there an exception?" and "is it still true this month?". Fix, date or delete.
3. **Open-book test**: go through our questions from Step 1 using only the note. Count what it answers.
   Rule chapters (grammar, reasoning, maths, science): 90% or more. Fact and word chapters: every question type, every official model
   paper item, and 50% or more of the facts. Below that: change the note, not the count. Record `answered/total` in the tracker.
4. **Cut pass**: remove 10% of the words. If nothing is lost, remove more.
5. **Phone test**: any block over 6 lines or any table cell over 2 lines gets split.
6. **Last section test**: compare the last section with the first. Same care, same detail.

## Step 6: Save and check
1. `node content-engine/check-note.mjs /tmp/n/<chapter-slug>.json "<codes>"` until it says `OK` (short form of `insert-notes.sql`, file outside the repo).
   Then fill `sql/insert-notes.sql` (a copy outside the repo) and run it. The row is hidden; it never overwrites a published note.
   Compare `md5(content_json::text)` with the md5 the checker printed: equal means nothing was lost on the way.
2. Run `sql/verify-notes.sql` for the whole batch: `problems` must be null. Then read `english_words` (English inside Hindi) and remove what is not needed.
3. Read the stored note once, both languages, as a student.
4. `node content-engine/next.mjs --mark-notes <slug> draft <answered/total>`.

## Stored form (`notes.content_json`)
Every text is `{ "en": "...", "hi": "..." }`; symbol-only text may be a plain string.
```json
{
  "estimated_read_mins": 5,
  "exam_lens": {}, "summary": {},
  "sections": [{
    "heading": {}, "evidence": "official", "covers": [101, 102],
    "core_concept": {}, "table": { "head": [{}], "rows": [[{}]] }, "formulas": [{}],
    "example": { "q": {}, "a": {} }, "short_trick": {}, "exam_trap": {}
  }],
  "quick_check": [{ "q": {}, "a": {} }],
  "chapter_slug": "light", "checked_on": "2026-12-24", "sources": "https://... https://..."
}
```
`slug` = `icg-cgcat-<chapter-slug>-notes`; `chapter` and `title` = registry name; new rows start `is_free = false`, with access assigned only by the reviewed first-five-row rule
(the app promises "First 5 published rows per subject FREE"); `is_published` = false: the owner publishes.

## Weak and strong (the same point)
Weak: "Refraction is a very important phenomenon. When light travels from one medium to another it bends. There are many examples."
Strong:
"Enters a **denser** medium → slows down → bends **towards** the normal.
Leaves it → speeds up → bends **away**.
Seen as: a pool looks shallow, a pencil looks bent, stars twinkle."
