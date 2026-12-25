# AFCAT content pipeline (v1, 2026-12-24)

Purpose: finish the remaining sets faster without lowering quality. `content-engine/core.md` and `afcat/exam.md`
win on every conflict. Nothing in this file relaxes a rule. It only fixes the order, the gates and the prompts.

Remaining per the tracker: 152 of 232 sets. The database shows 80 published rows, so the tracker is 10 sets behind
(see stage S0). Run `node content-engine/afcat-next.mjs --status` for the per-pass count.

## 0. Owner decisions (ask once per batch, not per set)

| Decision | Current answer |
|---|---|
| Block number | Set n = block n. Physics S1 = 1, Physics S2 = 2 (confirmed 2026-12-24) |
| Publish | Owner only, from the admin studio, after reading the exact list. The agent never publishes |
| Figure chapter | Rotated Figures: text-based alternative (owner's choice) |
| Where private files live | Decided 2026-12-24: stay outside Git. See section 8 |
| Rotated Figures insert | Decided 2026-12-24: HOLD. Not inserted until the stems are varied (section 10) |
| Published sets with known issues | Decided 2026-12-24: not changed by the agent. Listed for the owner (section 10) |

## 1. Batch rules

- One batch = one chapter, Set 1 and Set 2 (40 questions), or one chapter's Set 3 and Set 4. A batch starts only on the owner's `afcat next`.
- Order is the blueprint pass order (`afcat-next.mjs` PASSES). Do not skip a pass or a chapter.
- A batch that fails any hard gate is delivered short, with the failure named. Never padded.

## 2. Stages and gates

| Stage | Work | Gate (must pass to go on) |
|---|---|---|
| S0 Preflight | Run `afcat/sql/status.sql` on Supabase. Compare with the tracker. Check the slugs do not exist. Read the chapter card. | Tracker matches the database for this chapter. Slugs are free |
| S1 Fact pack | Only General Awareness, Current Affairs, Science, Art and Defence: list facts for the card lines, each with a source and an "as of" month. Put it in the private fact bank (section 8) | Stable facts: 1 official or 2 independent sources. Dated facts: searched on the writing day |
| S2 Plan | 20 rows: number, sub-type from the card, difficulty, planned answer letter, the 3 mistakes each item tests, fact or method used | 7 Easy / 10 Moderate / 3 Hard. Max 2 of one sub-type unless the card says more. No fact, passage or figure repeated from an earlier set of the chapter |
| S3 Draft | Stem, options and key first. Then the three solution blocks in English, then in Hindi | core.md sections 3, 4, 5. AFCAT English only: `question.hi` and `options.hi` are exact copies of the English |
| S4 Compute | Every numerical and reasoning item: key and each distractor computed by code from the stem numbers. Figures drawn by code | Code output matches the key. No hand-computed number is trusted |
| S5 Validate | `node content-engine/afcat/check-set.mjs <file> --set <n> --letters <string>` | Exit 0 (no errors). Warnings are read by hand |
| S6 Blind solve | A fresh pass that sees only stem and options. Writes a letter and one line of reasoning per item | 20 of 20 match the key, or the item is rewritten or dropped |
| S7 Attack and Hindi read | For each wrong option: "could a topper defend this?". Read the Hindi solutions alone | Any "yes" rewrites the item. Hindi is solvable without the English |
| S8 Halves compare | Q16-Q20 against Q1-Q5: length, difficulty, solution depth | Not thinner or easier. Otherwise rewrite |
| S9 Insert | Insert the row with an empty payload, then append chunks of at most 5 items (section 4) | Canonical md5 and length of the stored payload equal the local file |
| S10 Verify | `afcat/sql/verify.sql` | `problems` is null |
| S11 Mark and PR | `node content-engine/afcat-next.mjs --mark <slug> <n> draft`. Commit the tracker only. Push to the current branch. Open or update the PR | Only `docs/AFCAT-PROGRESS.md` changed in the commit |
| S12 Report | Hinglish summary: slugs, counts, validator result, blind-solve result, one sample item with its key, dropped items, next | Written, not skipped |
| S13 Publish | Owner only, from the admin studio | Never done by the agent |

## 3. Prompt blocks

Paste these at the start of the step. They are the whole contract for that step.

**Block A: batch start (S0)**
```
Read content-engine/core.md, content-engine/afcat/exam.md, content-engine/afcat/types.md,
content-engine/afcat/subjects/<subject>.md (the card row for this chapter) and docs/AFCAT-HANDOFF.md.
Task: <chapter>, Set <n> and Set <m>. Run S0. Do not write any question until the S2 plan is shown.
Hard limits: 20 questions per set, 7/10/3 levels, answer letters from afcat-next.mjs, no PYQ text, no EKT.
```

**Block B: plan (S2)**
```
Make a 20-row plan for <slug> Set <n>. Columns: no | sub-type (from the card) | level | planned letter |
mistake 1 | mistake 2 | mistake 3 | fact or method. Level counts 7/10/3. Letters: the string given, in order.
No stem text yet. Check the rows against the list of stems already stored for this chapter (all sets).
```

**Block C: writer (S3)**
```
Write the 20 items of the plan, in order. For each item: stem (complete, one task), four options (parallel,
similar length, the right one not the longest), correct_index from the planned letter, then solution.en
(short_trick max 180 chars, detailed max 450, exam_trap max 220; the three blocks say three different things),
then solution.hi in natural Devanagari Hindi (no English words except proper names and symbols).
question.hi and options.hi = exact copies of the English. "$" only for maths. No "All of the above".
No stem repeats a fact, number pattern or figure of an earlier set of this chapter.
```

**Block D: blind solver (S6), a separate chat or pass**
```
You will get 20 multiple-choice questions with four options each. Answer every one with a letter and one line
of working. Do not look for any key, solution or note. If none of the options is clearly right, say so.
```
The owner's reading of the result is the decision. A mismatch is never overruled by the writer.

**Block E: attacker (S7)**
```
For every wrong option of every item, state the strongest argument that it is correct. If the argument holds,
say ITEM and OPTION and why. Do not fix anything. Also read the Hindi solutions and mark any sentence you
cannot follow without the English.
```

## 4. Speed levers that do not cut quality

1. **Plan in bulk.** S2 for 2-3 chapters can be done in one pass, then each set is written separately.
2. **Code for maths and figures.** Keep one generator per type, as in `physics/build.mjs` and `rotated/text.mjs`:
   profit and loss, HCF-LCM, time and work, mensuration, heights, dice and cubes. The key and distractors come from
   code; only the wording is manual.
3. **Fact bank per chapter.** One private file per chapter: fact, source, "as of". Sets draw from it. No new searching
   for facts already in the bank.
4. **Repeat check before writing.** Pull the stored stems of the chapter and run the same similarity check against the
   new plan. `check-set.mjs` covers one set; the cross-set check is a manual step at S2.
5. **Validator first.** Counts, letters and length errors are caught in seconds, before the slow blind solve.
6. **Transfer in small chunks** (section 5).

What must not be cut: S4 computation, S6 blind solve, S7 attack and Hindi read, S8 halves compare, S10 verify.

## 5. Transfer to Supabase (lessons from 2026-12-24)

- Insert only from the verified local file, never from a payload typed out again. A hand-typed payload was inserted
  once and then deleted; it did not match the checked file.
- One SQL call carries at most 5 items. Build the row with `[]`, then append each chunk with
  `UPDATE public.test_payloads SET questions_json = questions_json || $c$[...]$c$::jsonb WHERE test_id = '<id>'`.
- Write Hindi as raw UTF-8 Devanagari. Do not write `\uXXXX` escapes: one bad escape makes Postgres reject the whole
  call (22P02) and the attempt is lost.
- After the last chunk, compare the stored payload with the local file:
  `SELECT md5(questions_json::text), length(questions_json::text), jsonb_array_length(questions_json) FROM public.test_payloads WHERE test_id = '<id>';`
  against `node jbcanon.mjs <file>` (canonical md5 and length). Both must match. jsonb sorts keys by length and bytes, so
  the canonical form is the same as the stored text.
- If a call fails, do not resend the same text. Check the failed chunk against the file and resend only that chunk.
- Delete an unfinished draft row (empty payload, hidden) before you stop. Never leave an empty set in the database.

## 6. Hard stops

- Any validator error, any blind-solve mismatch, any unverified numerical, any unverified fact: stop that set.
- A set that cannot keep the standard for all 20: deliver less and say so.
- Tracker and database disagree: fix the tracker from `status.sql` before writing anything new.
- Anything published, or a block number changed, without the owner's word: stop and ask.

## 7. English-only AFCAT, stated once

AFCAT is English only (notification para 8.1.3; `exam.md`). So `question.hi` and `options.hi` are copies of the English.
Solutions are English and natural Hindi. An earlier note that the Physics stems were "English in question.hi and must be
flagged" was wrong: this is the required form.

## 8. Private files (open decision)

- Payloads, fact banks, plans and generator outputs must not be committed. The repository is public (`AFCAT-HANDOFF.md`).
- Current location: `/home/user/afcat-private/`. That folder is outside the workspace root, so it is not captured in
  persisted snapshots and may be lost. Generators and checkers in the repo can rebuild the math and figure sets; hand-written
  GK and English sets cannot be rebuilt, so they need a durable copy.
- Decided 2026-12-24: the files stay where they are and are not copied into the repo. Reasons:
  1. The database is already a durable copy. Every published set's verified payload is stored in `test_payloads`, and
     `md5(questions_json::text)` can be compared with the local canonical md5 at any time.
  2. The only payloads that exist only locally are the Rotated Figures text sets. They are on hold (section 10) and can be
     rebuilt with `rotated/text.mjs` and `seedrot.mjs` from the fixed seeds.
  3. Moving them into a gitignored folder inside the workspace would not make them safer, and the repo is public.
- Rule that follows: before any local payload is deleted or replaced, confirm its md5 against the database, or against
  the seed and generator output.

## 9. Remaining work by pass (tracker view, 2026-12-24)

| Pass | Content | Sets remaining |
|---|---|---|
| 1st | Tier A Set 1-2 | 0 |
| 2nd | Tier B Set 1-2 | 4 (tracker reconciled with the database on 2026-12-24) |
| 3rd | Tier A Set 3-4 | 38 |
| 4th | Tier B Set 3-4 | 44 |
| 5th | Tier C and S Set 1-2 | 32 |
| 6th | Tier C and S Set 3-4 | 34 |
| | Total | 152 |

## 10. Known issues in current payloads (found by check-set.mjs, 2026-12-24)

- **Rotated Figures text payloads (local, HELD, not inserted):** many stems share one template ("A standard die lies with X
  on top..."). The checker warns on most pairs. The card rule "change what is asked, not only the numbers" is not met.
  Hold until the stems are rewritten with varied sub-types. Block plan stays: Set 1 block 1, Set 2 block 2.
- **Physics Set 2 Q14 (published):** the right option is much longer than the others. Not changed by the agent, because
  the set is already live. For the owner: fix it from the admin studio if you agree, and say so to the agent to record it.
- **Physics Set 1 and Set 2 (published):** the checker passes both (Set 2 with one warning). No blind-solve record (S6) and
  no Hindi read (S7) exist in the repo for either. Owner to decide whether to run them now.
