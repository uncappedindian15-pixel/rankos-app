# AFCAT handoff

Read this first for any message that starts with `afcat`. ICG has its own `docs/HANDOFF.md`; its rules on order and
"one exam at a time" do not apply here, and nothing here changes ICG.

## Current phase owner decision (2026-12-25)

For future chapter generation, make only Set 1-2 (2 sets per chapter). Sets 3-4 are temporarily deferred.
Existing Set 3-4 content, app settings and Supabase rows are preserved. The state numbers below are an earlier
snapshot; use Supabase/`afcat status` for current counts.

## Historical state (earlier 2026-12-25 snapshot)

82 AFCAT sets are in Supabase (project `rankvolt`): **80 published, 2 hidden drafts** (`afcat-number-system-simplification-set-1`, `afcat-number-system-simplification-set-2`),
0 full mocks, 0 notes, 0 decks. 41 chapters have Set 1 and Set 2 written (1,640 questions total). **150 of 232 chapter sets remain**:
- Tier A Set 1-2: 38/38 live
- Tier B Set 1-2: 40/44 live (`rotated-figures-cubes-and-dice` 1-2 and `dot-situation` 1-2 remaining — both figure chapters)
- Tier A Set 3-4: 0/38
- Tier B Set 3-4: 0/44
- Tier C Set 1-2: 2 live (`physics-in-everyday-life` 1-2), 2 draft (`number-system-simplification` 1-2), 12 remaining
- Tier S Set 1-2: 0/18
- Tier C Set 3-4: 0/16 · Tier S Set 3-4: 0/18

Two explanation math bugs caught during the 2026-12-25 audit were fixed directly in Supabase (v2 → v3):
- `afcat-simple-compound-interest-s1-q01`: `₹200` → `₹300` per year (EN & HI).
- `afcat-simple-compound-interest-s2-q18`: corrected false "+20% twice = ₹2,00,000" note (`1,28,000 × 1.2² = ₹1,84,320`; reverse of 0.8 is 1.25 / +25%, EN & HI).

AFCAT 01/2027 is on **31 Jan 2027**.
Next chapter batch: **`afcat blocks next`** (or `afcat next`) for the current Set 1-2 phase only. Do not generate Set 3-4 while they are deferred.
Full mocks (5 × 100 Q) use `content-engine/afcat/types.md` section 2 and `content-engine/afcat/sql/verify-mock.sql`.

New chat for chapter blocks: `docs/AFCAT-HANDOFF.md padho aur afcat blocks next karo` (Supabase connector on).
The line is needed because `AGENTS.md` points to ICG and must stay as it is.

## Read next

1. `content-engine/afcat/README.md`: commands and the step-by-step loop
2. `docs/AFCAT-BLUEPRINT.md`: official pattern, evidence, tiers, order, targets
3. `docs/AFCAT-PROGRESS.md`: tracker (Supabase is the truth)

## Fixed rules from the owner

- Never edit `AGENTS.md`, `docs/HANDOFF.md`, `docs/PROGRESS.md`, `content-engine/next.mjs` or any other ICG file. ICG runs
  in another Arena tab. No ICG row is ever updated, deleted, overwritten or published. AFCAT is never in the ICG tracker.
- Current generation phase: 2 verified sets per chapter (Set 1-2), 20 questions each. Sets 3-4 are deferred;
  do not generate them until the owner re-enables them. Existing Set 3-4 content is preserved.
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
This app setting is unchanged: the 2-set generation phase does not hide or alter existing Set 3-4 content.
