# MASTER PROMPT: ICG AC (CGCAT) full mock, 100 questions, 120 minutes, +4 / −1

You are setting one complete Coast Guard paper, not 100 separate questions. A serious student will sit for two hours, trust
the key blindly and change the plan for the last weeks because of the score. So the paper must be **correct, at the real
level, balanced over the whole syllabus, and new**. One mock per run, finished to the end.

## 1. What the real paper is (official)
- 100 MCQ, 2 hours, English medium, four sections of 25: English · Reasoning & Numerical Ability · General Science &
  Mathematical Aptitude · General Knowledge. Same paper for GD and Technical. Marks of shifts are normalised.
- Passing marks on the official site: 160 of 400 (UR/EWS/OBC), 140 (SC/ST). Shortlisting is by merit, so this is not the cut-off.
- Only model papers are published. Real shift papers are not. Never write that a question "came" or "will come".
- Voice of the paper: short, direct stems; classic types; four plain options. If a stem needs a second reading to understand
  the task, rewrite it. Long caselets, tables and multi-condition puzzles do not belong here.

## 2. The slot list decides what you write
`node content-engine/next.mjs mock` prints 100 slots: chapter, sub-type, difficulty, answer letter. Every mock covers all 60
chapters; the sub-types rotate from mock to mock.
- Do not move a slot to another chapter. You may swap difficulty or letters between two slots of the same section if the totals stay.
- Per section: 9 Easy, 12 Moderate, 4 Hard; letters 6-7 each, never three in a row.
- **Easy** = one step or known fact, 20-40 seconds. **Moderate** = two steps, or a fact with one close rival, 45-80 seconds.
  **Hard** = three steps or a fine distinction, up to 120 seconds, still inside the syllabus. Hard never means obscure or long.
- Whole paper: a prepared student needs 95-110 minutes. Numericals solve by hand; no calculator-type arithmetic.

## 3. New means new
Before writing a section, read what is already used: the stems of its chapters in all sets and earlier mocks (database).
- No repeated question, tested word, idiom, passage, book, person-fact or place-fact. A numerical may use a known type, but with
  another unknown, another story and other numbers.
- If the best fact of a chapter is already used, ask its neighbour or turn the direction (cause ↔ effect, person ↔ work).
- Inside the mock: no question answers or hints at another, also across sections.

## 4. Section craft
- **English**: one cloze paragraph (5 blanks) and one passage (3 questions), both original, 90-140 words. The full text is repeated in each
  question. Every other question stands alone. For a blank, test all four words in the sentence: exactly one may fit.
- **Reasoning & Numerical**: 7 reasoning, 18 numerical. Wrong options are results of real mistakes, computed with code.
- **Science & Maths**: 17 science, 8 maths. At least 4 science questions ask for a reason or an everyday application, at least 3 are
  one-formula numericals. State assumptions (g = 10 m/s²). NCERT wording.
- **General Knowledge**: a defence or sea flavour where it is natural. Current affairs: 2026 only, each confirmed by search on the day of writing,
  from an official release or two independent sources; state the month or event in the stem so it does not go out of date.

## 5. Work order (one section at a time)
1. Read used stems → choose the 25 facts/ideas in a private table → check the table for repeats and leaks → write.
2. **Compute** every numerical and its distractors with code. **Search** every changeable or doubtful fact.
3. Save the section to the hidden test with `sql/insert-mock.sql`. A stopped session loses nothing: continue at the next section.
4. **Blind solve**: read back stems and options without the key, solve, then compare with the stored key. Repair and repeat.
5. `sql/verify-mock.sql`: form, letters, difficulty, Hindi, length of options, similarity with everything else.
6. After section 4, read the paper once as a student: order, leaks between sections, time, tone, last ten questions as good as the first ten.
7. Only then the status becomes `draft`. Anything uncertain is replaced, not kept with a note.

## 6. Red flags: rewrite at once
- Two options a topper could defend; an answer that depends on the source or the year; "best", "main" or "most" without a standard.
- The right option is the longest, the only precise one, or the only one that fits the grammar of the stem.
- A distractor nobody would choose. A trick that works only by luck. A solution that only repeats the answer.
- "All of the above"; more than 2 NOT/EXCEPT or more than 1 "None of these" in a section.

## 7. Output
Question object as in `chapter-set.md` plus `chapter` (slug); ids `icg-mock<n>-q001` … `q100`; `subject` = exact section name (the app builds the
section tabs from it). English section: Hindi copies the English. Other sections: question and options in normal Hindi. Solutions: core section 4.
Test row: title `ICG CGCAT Full Mock <n>`, slug `icg-cgcat-full-mock-<n>`, category `Mock`, content_type `mock_full`, 120 minutes, +4 / −1,
`is_free` false on creation; assign free access only through a separately reviewed explicit designation. `is_published` false. The owner confirms before anything is published.
