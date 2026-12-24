# Content engine

One system for all content. The owner only types a short command; the agent does the rest.

## Owner commands (nothing else to explain)

| You type | What happens |
|---|---|
| `next` | next batch in the order chapter sets → full mocks → short notes (4 per batch) → flashcards: written, verified, uploaded as drafts, progress saved |
| `notes` or `notes <chapter>` | the next 4 short notes, or the note of one chapter (English + Hindi), saved as drafts (`types/short-notes.md`) |
| `cards` or `cards <chapter>` | next 12 flashcard decks, or the deck of one chapter: 25 cards, saved as a draft (`types/flashcards.md`) |
| `status` | how much is done and what is next |
| `theek nahi: <what>` | the rule is changed here, so every later set follows it |
| `publish` | drafts listed, then published after your confirmation |

New chat: `AGENTS.md padho aur next karo` (Supabase connector on).

## Agent loop for `next`

1. `node content-engine/next.mjs` prints the full prompt for the next sets. Follow it; do not rely on memory.
2. Compare PROGRESS with the database (`select slug,is_published from tests where exam_id='icg-cgcat'`).
   If a set exists there, `--mark` it instead of writing it again.
3. Per set, one at a time: write → solve blind and compute with code / search facts → `sql/insert.sql`
   (fill a copy outside the repo; never commit questions or answers) →
   `sql/verify.sql` → fix until `problems` is null → `node content-engine/next.mjs --mark <slug> <set> draft`.
4. Commit, push, PR, merge to `main`.
5. Reply briefly in Hinglish: what was made, 1 sample, anything dropped or uncertain.

Full mock (chapter sets are finished, so `next` means this): `node content-engine/next.mjs mock` prints the prompt and the 100 slots
(`mock <n> slots` = slots only). Follow the work order in `types/full-mock.md`, save each section with `sql/insert-mock.sql`, check with
`sql/verify-mock.sql`, then `node content-engine/next.mjs --mark-mock <n> draft`. Tracker: `../docs/ICG-MOCKS.md`.

Short notes (sets and mocks are finished, so `next` means this): `node content-engine/next.mjs notes 4` prints the prompt and the tasks
(`notes <slug>` = one chapter). Most asked chapters come first. Per note, one at a time: `sql/notes-questions.sql` → research →
write → attack and open-book test → `check-note.mjs` → `sql/insert-notes.sql` → `sql/verify-notes.sql` until `problems` is null →
`node content-engine/next.mjs --mark-notes <slug> draft <answered/total>`. Tracker: `../docs/ICG-NOTES.md`.
Fewer than 4 good notes is better than 4 rushed ones.

Flashcard decks (sets, mocks and notes are finished, so `next` means this): `node content-engine/next.mjs cards 12` prints the
pipeline prompt and the tasks (`cards <slug>` = one chapter). Design and gates: `../docs/ICG-FLASHCARDS-PLAN.md`. Per deck, one at a
time: `sql/cards-questions.sql` → research and the fact matrix → write → blind answer and attack → `check-cards.mjs` →
`sql/insert-cards.sql` → `sql/verify-cards.sql` until `problems` is null → `node content-engine/next.mjs --mark-cards <slug> draft 25 <covered>/<total> <answered>/<total>`. Tracker: `../docs/ICG-FLASHCARDS.md`.
Twelve per batch, still one deck at a time and the same gates: quality never pays for speed.

For PYQ: read `core.md`, `exams/icg-cgcat.md`, the subject file and the type file first.

## Files

- `core.md`: shared quality, solution and language rules
- `exams/`: exam level and pattern
- `subjects/`: four subject master prompts with a card for every chapter and set
- `types/`: chapter set, full mock, PYQ, short notes, flashcards
- `sql/`: upload and check templates
- `check-note.mjs`: checks a note file before upload and prints the md5 the stored row must have
- `check-cards.mjs`: the same for a 25-card deck (caps, duplicates, leakage, coverage, Hindi parity) and its md5
- `AGENT-TIPS.md`: tool limits, dead ends and working recipes from earlier sessions
- `../docs/ICG-BLUEPRINT.md`, `../docs/PROGRESS.md`: what to make and what is done

A new exam later = one `exams/` file, subject files, its blueprint and progress table.
`next.mjs` currently handles `icg-cgcat` only.
