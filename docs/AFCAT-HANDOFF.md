# AFCAT handoff

Read this first for any message that starts with `afcat`. ICG has its own `docs/HANDOFF.md`; its rules on order and
"one exam at a time" do not apply here, and nothing here changes ICG.

## State (2026-12-23)

Setup is finished. No AFCAT question has been written or uploaded. AFCAT 01/2027 is on **31 Jan 2027**.
Next: Supabase connector on → `afcat status` → `afcat next` (first chapter: Coding-Decoding & Blood Relations).

## Read next

1. `content-engine/afcat/README.md`: commands and the step-by-step loop
2. `docs/AFCAT-BLUEPRINT.md`: official pattern, evidence, tiers, order, targets
3. `docs/AFCAT-PROGRESS.md`: tracker (Supabase is the truth)

## Fixed rules from the owner

- ICG content, trackers, rows and workflow files are never touched. AFCAT is never tracked in the ICG tracker.
- `exam_id` `afcat`; slugs `afcat-<chapter>-set-<n>`; question ids `afcat-<chapter>-s<n>-q01`.
- Every query is limited to `exam_id = 'afcat'`. No unfiltered UPDATE or DELETE. Check the slug before insert.
- All inserts are drafts. Publish only after `afcat publish` and the owner's yes to the exact list.
- Public repo: no questions, answer keys, payloads, secrets, user data, copyrighted PDFs or PYQ text in Git.
- No change to auth, keys, domains, project settings or Vercel. A schema or registry change is explained first.
- EKT stays out. Invented questions are never called PYQs. No "will definitely come".
- Order of quality: correct, AFCAT-relevant, real exam level, learnable. 4 options, one defensible answer.
- Question and options in English; three short solution blocks in English and natural Hindi.
- Work only on the current Arena branch; PR from that branch. Reply in simple Hinglish.

## Waiting for the owner

1. **Supabase connector**: off during setup, so rows already in the database under `afcat` are unchecked.
2. **Sets shown in the app**: AFCAT has no `setsPerChapter` in `src/core/exams.js`, so the app shows 5 set places in every
   chapter. The plan has 2. Proposed: `setsPerChapter: 2` for `afcat` only.
3. **English-only notice**: `ENGLISH_ONLY_PAPER_NOTE` in the same file has ICG only. Proposed: add AFCAT.
4. **`AGENTS.md`** sends every agent to the ICG handoff. Proposed: one added line that sends `afcat ...` messages here.
