# AFCAT handoff

Read this first for any message that starts with `afcat`. ICG has its own `docs/HANDOFF.md`; its rules on order and
"one exam at a time" do not apply here, and nothing here changes ICG.

## State (2026-12-24)

64 AFCAT sets are in Supabase (project `rankvolt`): 63 published, 1 hidden draft (Probability & Statistics Set 2),
0 notes, 0 decks. 32 chapters have Set 1 and Set 2 written (1,280 questions in total). 168 of 232 sets remain.
AFCAT 01/2027 is on **31 Jan 2027**.
Checked on 2026-12-24 against the database (the truth): Biology & Environment, Science & Technology and Clocks &
Calendars Set 1-2 are published in the database, and the tracker was corrected to match. Tracker cleanup earlier on
the same day: PR #143 merged as the newest tracker; PR #118 and #135 closed as superseded by it.
Next: only on the owner's `afcat next` (next chapter: Art & Culture, Set 1 and 2).

New chat: `docs/AFCAT-HANDOFF.md padho aur afcat next karo`. The line is needed because `AGENTS.md` points to ICG and
must stay as it is.

## Read next

1. `content-engine/afcat/README.md`: commands and the step-by-step loop
2. `docs/AFCAT-BLUEPRINT.md`: official pattern, evidence, tiers, order, targets
3. `docs/AFCAT-PROGRESS.md`: tracker (Supabase is the truth)

## Fixed rules from the owner

- Never edit `AGENTS.md`, `docs/HANDOFF.md`, `docs/PROGRESS.md`, `content-engine/next.mjs` or any other ICG file. ICG runs
  in another Arena tab. No ICG row is ever updated, deleted, overwritten or published. AFCAT is never in the ICG tracker.
- 4 verified sets per chapter (Set 1-4), 20 questions each.
- `exam_id` `afcat`; slugs `afcat-<chapter>-set-<n>`; question ids `afcat-<chapter>-s<n>-q01`.
- Every query on content tables is limited to `exam_id = 'afcat'`. No unfiltered UPDATE or DELETE. Check the slug before insert.
- All inserts are drafts. Publish only after `afcat publish` and the owner's yes to the exact list.
- Public repo: no questions, answer keys, payloads, secrets, user data, copyrighted PDFs or PYQ text in Git.
- No change to auth, keys, domains, project settings or Vercel. A schema or registry change is explained first.
- EKT stays out. Invented questions are never called PYQs. No "will definitely come".
- Order of quality: correct, AFCAT-relevant, real exam level, learnable. 4 options, one defensible answer.
- Question and options in English; three short solution blocks in English and natural Hindi.
- Work only on the current Arena branch; PR from that branch. Reply in simple Hinglish.

## App settings for AFCAT (`src/core/exams.js`, approved by the owner on 2026-12-23)

`setsPerChapter: 4`, the matching note, and the English-only notice. Other exams keep their own values.
