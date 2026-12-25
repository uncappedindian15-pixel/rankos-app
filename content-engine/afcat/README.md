# AFCAT content workflow

Separate from ICG. Everything AFCAT needs is in this folder, `content-engine/afcat-next.mjs` and `docs/AFCAT-*.md`.
The only shared file is `content-engine/core.md` (read only). `AGENTS.md`, ICG files and the ICG tracker are never edited from here;
ICG work runs in another Arena tab at the same time.

Every chapter gets 4 verified sets of 20 questions: 58 × 4 = 232 sets.

## Owner commands

| You type | What happens |
|---|---|
| `afcat setup` | done on 2026-12-23; checks that files, tests and official facts are still right |
| `afcat status` | `sql/status.sql` on Supabase (the truth), then `node content-engine/afcat-next.mjs --status`; the tracker is fixed if it differs |
| `afcat next` / `afcat blocks next` | the next 2 chapter sets (40 Q): written, verified, uploaded as drafts |
| `afcat mock <1-5>` | build 1 full mock (100 Q, 120 min, +3/−1, `types.md` section 2), verify with `sql/verify-mock.sql`, upload as draft |
| `afcat pyq <topic or year>` | evidence for that topic or paper from `evidence.json` and the blueprint, plus fresh pattern-based ideas. No PYQ text is copied |
| `afcat notes <chapter>` | bilingual chapter-wise short notes (`notes.md` + `notes-next.mjs` + `check-note.mjs`), saved as hidden draft |
| `afcat notes next` | next 2 pending chapters in Blueprint Tier `A→B→C→S` order (`notes-plan.json`) |
| `afcat notes status` | live DB audit (`sql/notes-status.sql`) + `node content-engine/afcat/notes-next.mjs --status` |
| `afcat cards <chapter>` | 25-card deck, saved as a draft |
| `afcat publish` | exact list of draft slugs and counts first; published only after the owner confirms that list |

A plain `next` still means ICG. New chat: `docs/AFCAT-HANDOFF.md padho aur afcat next karo` (Supabase connector on).

## Agent loop for `afcat next`

1. Run `sql/status.sql`. If a set exists there, mark it in the tracker instead of writing it again.
2. `node content-engine/afcat-next.mjs` prints the full prompt for the next sets. Follow it; do not rely on memory.
3. Read the AFCAT questions already stored for the chapter (all sets, draft and live). Repeat nothing.
4. One set at a time: private 20-row plan → write → blind solve → compute every numerical and distractor with code →
   check facts → read the Hindi alone.
5. Keep the payload outside the repo (`/tmp/afcat/<slug>.json`). This repo is public: no question, answer key or
   payload is ever committed, not even for a moment, because Git keeps history.
6. Fill `sql/insert.sql` outside the repo and run it. It does nothing if the slug already exists.
7. `sql/verify.sql` → fix until `problems` is null.
8. `node content-engine/afcat-next.mjs --mark <slug> <1|2|3|4> draft`. This writes `docs/AFCAT-PROGRESS.md` only.
9. Commit tracker metadata, push, PR from the current Arena branch.
10. Report in simple Hinglish: created, count, verifier result, one sample with its answer, dropped or uncertain, next.

## Files

- `exam.md`: official facts, level, language, style
- `subjects/`: four subject prompts with a card for every chapter and set
- `types.md`: AFCAT values for chapter set, mock, PYQ, notes and cards
- `notes.md`: world-class chapter-wise notes charter, 7 laws, 100-pt rubric, subject playbooks, 8-step loop
- `notes-plan.json`: structured blueprint for all 58 AFCAT chapters (`must_cover`, `is_free`, `evidence`, `dated_facts`, `requires_diagram`)
- `notes-next.mjs`: chapter-wise notes CLI orchestrator (`--status`, `--validate-plan`, `--mark`, `<slug>`)
- `check-note.mjs`: automated validator, 100-pt quality scorer, SVG verifier, `--bank` overlap check, `--sql` emitter, canonical `md5`
- `evidence.json`: which question numbers of each paper belong to which chapter (metadata only)
- `sql/`: status, insert, verify, publish + `notes-status`, `notes-questions`, `insert-notes`, `verify-notes` (all limited to `exam_id = 'afcat'`)
- `../afcat-next.mjs`: next batch, status and tracker marks; writes only `docs/AFCAT-PROGRESS.md`
- `../../docs/AFCAT-BLUEPRINT.md`, `../../docs/AFCAT-PROGRESS.md`: what to make, what is done
