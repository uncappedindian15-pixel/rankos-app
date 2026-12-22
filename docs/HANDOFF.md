# Handoff: read this first in a new chat

The owner writes in Hinglish (reply in Hinglish, simple words). They say **"next"** to get the next batch.
This repo is public: never commit secrets, user data, or unpublished question content/answers.

## On every new chat / "next"

Follow `content-engine/README.md`. It holds the loop, prompts and SQL. Do not ask the owner to re-explain.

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
- Master prompts live in `content-engine/` (created 2026-12-22 at the owner's request).

## Current state (2026-12-22)

- Exam: CGCAT Stage-I tentatively 16 Jan 2027. 100 MCQ, 120 min, +4/−1, 25 each in 4 sections.
- App registry is updated to the official 4 sections / 60 chapters.
- Pilot: "Percentage, Profit-Loss & Expenditure" Set 1 is in the database as a **draft**, waiting for the owner's approval of style and level.
  Publish it only after approval (Admin Studio → Manage → Publish).
- Plan targets: chapter sets about 24 Dec – 5 Jan, then mocks, PYQs, notes and flashcards by about 15 Jan (targets, not guarantees).
- Short notes are single-language today; a Hindi toggle needs a code change.

## Open items

- Asked the owner: 4 sets instead of 2 for the 9 tier-A chapters? Not answered yet; keep 2 until they say yes.
- Pilot percentage Set 1 is a draft awaiting approval.
