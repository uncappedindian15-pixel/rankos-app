# Handoff: read this first in a new chat

The owner writes in Hinglish (reply in Hinglish, simple words). They say **"next"** to get the next batch.
This repo is public: never commit secrets, user data, or unpublished question content/answers.

## On every new chat / "next"

1. Read this file, `PROGRESS.md`, `ICG-BLUEPRINT.md` and `ICG-content-plan.md`.
2. Check the database (Supabase project `rankvolt`, ref `abqhlzkrbrgoyzsbmwel`):
   `select slug, chapter, total_questions, is_published from tests where exam_id='icg-cgcat' order by created_at;`
3. Take the next unfinished set in `PROGRESS.md`, chapters in blueprint tier order A → B → C → S (finish both sets of a chapter).
4. After each batch: update `PROGRESS.md`, commit, push, and merge to `main` so the next chat sees it.

## Owner's rules

- ICG Assistant Commandant (`icg-cgcat`) only, one exam at a time.
- Order: chapter sets (2 × 20 Q per chapter) → full mocks → PYQs → short notes → flashcards.
- Quantity matters a lot. "Quality" means a high chance of the question type appearing in the exam, not hardness,
  plus good solutions. Level must match the real paper (direct, easy to moderate, speed oriented).
- Quality must stay the same from the first chapter to the last.
- The owner cannot check questions. Verification is the agent's job: no wrong question or answer.
- Solutions have 3 coloured blocks and stay short: (1) `short_trick`: trick or memory trick, else a one-line direct way;
  (2) `detailed`: explanation and concept; (3) `exam_trap`: where students go wrong.
- English mode: English with a little Hinglish is fine. Hindi mode: Hindi only, hardly any English terms.
- PYQs: verify answers independently, reword, own solutions, label "memory-based"; never label invented questions as PYQ; no paywall bypass.
- A separate master prompt per exam and per content type is wanted later, but the owner said not to create prompts yet.

## Current state (2026-12-22)

- Exam: CGCAT Stage-I tentatively 16 Jan 2027. 100 MCQ, 120 min, +4/−1, 25 each in 4 sections.
- App registry is updated to the official 4 sections / 60 chapters.
- Pilot: "Percentage, Profit-Loss & Expenditure" Set 1 is in the database as a **draft**, waiting for the owner's approval of style and level.
  Publish it only after approval (Admin Studio → Manage → Publish).
- Plan targets: chapter sets about 24 Dec – 5 Jan, then mocks, PYQs, notes and flashcards by about 15 Jan (targets, not guarantees).
- Short notes are single-language today; a Hindi toggle needs a code change.

## Keeping quality constant (every batch)

- At most 2 sets (40 Q) per "next". Finish and verify one set before writing the next.
- Before writing, reread the chapter's row in `ICG-BLUEPRINT.md`. Cover every model-paper type listed there first
  (about 12 of 20 in Set 1), then other syllabus types. Vary the pattern, not just the numbers.
- Save the set as JSON outside the repo, run `node scripts/check-set.mjs set.json [earlier sets]`, upload only on OK.
- After upload, check for repeats across the database:
  `select q->'question'->>'en', count(*) from test_payloads p, jsonb_array_elements(p.questions_json) q group by 1 having count(*)>1;`
- Note: the pilot percentage set was made before the blueprint. Its Set 2 must cover percent relations between
  numbers, chained percentages, percentage simplification and salary comparison chains.

## How to upload a set

- `tests`: `slug` = `icg-cgcat-<chapter-slug>-set-<1|2>`, `title` = `<Chapter> — Set <n>`, `exam_id='icg-cgcat'`,
  `category='Mock'`, `subject`/`chapter` exactly as in `src/core/syllabi.js`, `duration_mins=24`, `total_questions=20`,
  `positive_marks=4`, `negative_marks=1`, `content_type='block'`, `block_number=<n>`, `is_published=false`, `is_free=false`.
- `test_payloads`: `test_id`, `questions_json` = array of
  `{id, pyq_tag:'Practice', difficulty:'Easy|Moderate|Hard', correct_index:0-3, question:{en,hi}, options:{en:[4],hi:[4]},
  solution:{short_trick:{en,hi}, detailed:{en,hi}, exam_trap:{en,hi}}}`.
- Difficulty mix (Easy/Moderate/Hard): Set 1 = 8/10/2, Set 2 = 4/11/5.

## Quality gate (every set)

Re-solve each question blind; compute numericals with code; source facts; exactly one correct option;
options differ; English and Hindi say the same; vary the correct letter; read back from the database and compare.
Drop anything uncertain.
