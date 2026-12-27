# ICG flashcards: the pipeline (design)

60 decks × 25 cards = **1,500 cards = 3,000 bilingual strings**. A wrong flashcard is worse than a wrong question:
a question is solved once, a card is read a hundred times and memorised as truth. So the pipeline is built backwards
from one rule: **nothing reaches the database that a machine and a second human-style pass have not both cleared.**

Prompt: `content-engine/types/flashcards.md`. Machine gate: `content-engine/check-cards.mjs`.
Upload/verify: `content-engine/sql/insert-cards.sql`, `content-engine/sql/verify-cards.sql`.
Tracker: `docs/ICG-FLASHCARDS.md`. Command: `node content-engine/next.mjs cards`.

## 1. What "no mistake" means here (the acceptance bar)

A deck is done only when all eight hold. Gates are named so a failure can be quoted exactly.

| # | Bar | Gate |
|---|---|---|
| 1 | Every card is factually true, dated where it can change, and provable from a named source | S1, S2, S6 |
| 2 | One card = one fact; the front has exactly one answer in the syllabus | S5 (`one answer`) |
| 3 | Nothing contradicts the chapter's short note, its 40 bank questions or the model paper | S2 |
| 4 | English and Hindi say the same thing, same numbers, same answer | S5 (`numbers`), S7 |
| 5 | 25 cards, every sub-type code of the chapter covered, no duplicated front/back, no answer leaked | S5 (`cover`, `dupe`, `leak`) |
| 6 | A student can answer the front, then find the answer in the first 4 words of the back | S7 (`flash test`) |
| 7 | The row is hidden (`is_published = false`), version 1, and the stored md5 equals the checked file | S6 |
| 8 | It reads correctly at 360 px in both languages (no overflow, back fits the card) | S7 |

## 2. The eight stages

```
queue ─► ground ─► matrix ─► write ─► attack ─► machine gate ─► upload ─► proof
 S0       S1        S2        S3       S4         S5              S6        S7
                                                                    │
                                              fix and repeat S3–S6 ◄┘
```

| Stage | What happens | Who/what stops it |
|---|---|---|
| **S0 queue** | `next.mjs cards 4` picks the next 4 chapters: most-asked first (official model-paper count, then AFCAT 2026 shifts, then chapter number). Prints the chapter card, the sub-type codes, the category and the note slug. | `docs/ICG-FLASHCARDS.md` status `-` |
| **S1 ground** | Pull the evidence for one chapter: our 40 bank questions (`sql/cards-questions.sql`), the stored short note of the chapter, the compare-between-our-sets types, and the outside source (NCERT/official/one standard reference). Nothing is written before this. | a fact without a source is dropped, not guessed |
| **S2 matrix** | Fill a 3-column private table: **code → fact → how it is asked**. Every code must get at least 2 facts, one of them a number/name that a paper can ask cold. This table is the deck's skeleton, and the only place where "nice extra" facts are rejected. | a code with no fact = the deck is not written yet |
| **S3 write** | Cards are written in the short form (`[english, hindi]` pairs), one fact per card, order = how often we would ask it, not chapter order. | `check-cards.mjs` caps |
| **S4 attack** | Two passes on the written deck: (a) *blind answer* — answer each front without looking, then compare; (b) *defence* — for the fact on each back, ask “could a good student defend the opposite?”. Any card that needs a caveat is rewritten or cut. Numbers are recomputed with code, never in the head. | rewrite or cut |
| **S5 machine gate** | `node content-engine/check-cards.mjs /tmp/c/<slug>.json "<codes>"`. Prints caps, duplicate, leak, parity, banned-word and coverage problems, writes `<slug>.deck.json` and the md5 the row must have. **`PROBLEMS` must be empty.** | exit code + printed list |
| **S6 upload** | `sql/insert-cards.sql` (hidden, version 1) → compare `md5(cards_json::text)` with the checker's md5 → `sql/verify-cards.sql` for the batch → `problems` must be null in every row. | md5 + `problems` |
| **S7 proof** | Open-book proof: for each of the chapter's 40 bank questions, can the deck alone answer it? Record `answered/total`. Then one 360 px render check of both languages and one flash test of 10 random cards. `--mark-cards <slug> draft <answered/total>`. | tracker cell |

**Stop rule:** if two decks in a row fail S4 twice, stop the batch and report — a chapter whose facts are unclear
needs the owner's decision, not more writing.

## 3. The card contract (what a card is)

```json
{ "id": "c07", "code": 102, "tag": "VALUE",
  "front": { "en": "…", "hi": "…" },
  "back":  { "en": "…", "hi": "…" },
  "hint":  { "en": "…", "hi": "…" } }
```

- `front` ≤ 90 chars, single line, ends with `?` or `:` — it is a question or a cue, never a statement.
- `back` ≤ 200 chars, at most 2 lines: **the answer first** (in the first 4 words), then one hook, difference or example.
- `hint` ≤ 90 chars, single line: the memory hook (mnemonic, “not to be confused with …”). Optional but expected on
  every card where a trap exists. It is shown under the answer.
- `tag` is one of `FORMULA · VALUE · NAME · DATE · UNIT · DEF · RULE · TRAP` (upper case, language-neutral).
- `code` = the chapter sub-type code from the task (101, 102, 201 …) so the gate can prove coverage.
- `id` = `c01` … `c25`, stable, never reused inside a deck.
- No yes/no cards, no lists longer than 4 items, no “all of the above”, no card that gives another card's answer away.
- Cards test the **fact behind** our questions; they never copy a question stem, and never claim to be a previous-year card.

## 4. Grounding: where a card may come from

1. **The stored short note of the same chapter** (first). Cards are the recall layer of that note: if a card and the
   note disagree, the note is researched again and one of them is corrected before upload. Never both kept.
2. **Our 40 bank questions** of the chapter (two sets, plus any mock/model-paper item): what is actually asked, and
   the three distractors that show where students slip — that is what a `TRAP` card records.
3. **One outside source**, named in the task log: NCERT chapter, ISRO/official page, a standard dictionary for the
   English chapters. A fact that changes with time carries **“as of <Month Year>”**.
4. Facts already listed as unsafe in `AGENT-TIPS.md` (Gaganyaan dates, Agni-5 range, Chandrayaan-4 year, …) are never
   carded. If the chapter cannot avoid one, the card is dropped and the deck's `answered/total` says so.

## 5. Bilingual laws (same as notes, no exceptions)

- `hi` = natural Devanagari Hindi, meaning translated; numbers, units, symbols and proper names stay as they are.
- English chapters (`vocab`): the tested word or sentence stays in English inside `hi`; only the instruction, the
  meaning and the hint are Hindi.
- Same line count, same number tokens (sorted), same `**bold**` pairs. No Hindi script in `en`, Hindi required in `hi`.
- No `$` anywhere (money and maths both written plainly: ×, ÷, √, ², π), no literal `"` inside a string (it breaks
  the upload pair-split), no banned claim (`guarantee`, `100% sure`, `every year`, `will definitely`, `as we know`,
  गारंटी, हर साल).

## 6. Error taxonomy (what has actually gone wrong before, and the catcher)

| Id | Failure | Caught at |
|---|---|---|
| E1 | cap overrun (front/back/hint too long) | S5 caps |
| E2 | Hindi line added/dropped in translation | S5 `lines` |
| E3 | number changed in translation (`दो` → `2`) | S5 `numbers` |
| E4 | literal `"` inside a string → upload pair-split corrupts the deck | S5 `quote` + md5 at S6 |
| E5 | two plain strings where a pair was meant (a 2-item list is read as en/hi) | S5 `pairs` |
| E6 | duplicate front (same question twice) or duplicate back (same answer twice) | S5 `dupe` |
| E7 | one card's answer sitting in another card's front | S5 `leak` |
| E8 | a code with no card (a whole sub-type missing) | S5 `cover` |
| E9 | card contradicts the note or the key of a bank question | S2 + S7 |
| E10 | time-sensitive fact without “as of” | S5 `dated` + S1 |
| E11 | published by accident (`is_published` defaults to **true**) | S6 hidden check |
| E12 | md5 mismatch → stored JSON is not the checked file | S6 md5 compare |

## 7. Batch policy

- **12 decks per batch** (the owner's word on 24 Dec 2026; `next.mjs cards` defaults to 12). Still **one at a time, end
  to end**: S1→S7 for a chapter before the next starts, so a deck never shares a stage with another. `/tmp` does not
  survive, so each deck is uploaded as soon as S5 passes.
- A bigger batch changes **nothing** about the bar: same 25 cards, same caps, same 8 gates, same per-deck md5. If the
  batch cannot be finished inside a session, the finished decks are already in the database and the tracker is marked
  — the batch resumes from the next `-` row. Quality never pays for speed.
- A deck that fails S4 twice is dropped from the batch and reported, whatever the batch size.
- Every deck is inserted hidden (version 1), gated in S6, **then published in the same loop**: the admin studio has
  no publish control (owner, 24 Dec 2026), so the gate is the only publish switch. Order per deck: insert hidden →
  `verify-cards.sql` problems null → `UPDATE ... SET is_published = true` → `--mark-cards <slug> live`. Any later edit
  bumps `version` (phones cache by `id@version`), so an edit is always: re-run S1–S6 on that chapter, then re-publish.
- 5 batches of 12. After every batch a random audit: 5 cards from 2 audited decks are re-proved from the source, and
  the audit line goes into `docs/HANDOFF.md`.

## 8. Tracker columns (`docs/ICG-FLASHCARDS.md`)

`# | Chapter | slug | Status | Cards | Codes | Open book | Checked on`

- `Cards` = 25. `Codes` = covered/total of the chapter's sub-types (from S5).
- `Open book` = how many of the chapter's own 40 bank questions the deck alone answers (S7).
- `Checked on` = the date the facts were verified (drives the pre-exam re-check list).

## 9. Pilot run (proof that the gates bite)

Deck 1: `icg-synonyms-and-antonyms-cards` (English, `vocab`).

| Gate | Result |
|---|---|
| S5 `check-cards.mjs` | 25 cards, en 4114 / hi 3774 chars, codes 101:13 201:12, `OK` |
| Negative test | 8 planted faults (bad tag, number changed in Hindi, statement front, 3-line back, literal quote, duplicate front) all caught, exit 1 |
| S6 insert | hidden, `is_free` true (chapter 4), version 2, md5 `7fed7aee969a25411cdff9cab7720c85` = checker md5 |
| S6 `verify-cards.sql` | `problems` null |
| S7 open book | 24/40 of the chapter's own questions answered by the deck alone |

Two lessons went straight into `AGENT-TIPS.md`: `ON CONFLICT (exam_id, slug)` (slug alone fails with `42P10`), and the
`verify-cards.sql` CTE must carry the task codes (else `42703`). The pilot also proved the S2 rule: carding our own set
words before mock-only words lifted the open-book count with no change in deck size.

### 9.1 Six decks later: what the gates caught (2026-12-24)

| Deck | md5 (row) | Gate |
|---|---|---|
| synonyms (vocab, ch 4, free) | `7fed7aee969a25411cdff9cab7720c85` | null |
| idioms (vocab, ch 5, free) | `25db246f3e41b0ecc74687f9bf964f51` | null |
| cloze (vocab, ch 2, free) | `c7b124a15859af0fea71eb9d8c36fb2d` | null |
| percentage (formula) | `af77ff5741491b5955a4a3857bcef3cc` | null |
| speed (formula) | `f63ce1ca9d64a2d7a7b855d97f254c80` | null |
| ratio (formula) | `b0a78b451a166ab0252cca59d99f6a46` | null |

1. **A gate that only one tool knows is not a gate.** `check-cards.mjs` let an English front through in a `formula` deck, and
   three decks went in with `front.hi == front.en` before the S6 gate failed all 75 cards. Both tools now carry the same rule,
   and the rule is about what the reader sees: the Hindi toggle renders `front.hi`.
2. **The open-book column had a made-up denominator.** "/40" was an assumption; the chapters hold 29-56 questions. The column is
   now `answered / the chapter's real count`, judged by one stated standard per category, and the two vocab decks show the
   lesson plainly: idioms 1/39, synonyms 4/56 — a word deck must card the bank's words.
3. A 26-card deck and a four-card md5 drift both came from typing the row by hand. The insert payload is proof-read against the
   deck file with the per-card hash, and the card count is taken before a line is written.

### 9.2 Batch 1 closed: twelve decks (2026-12-24)

All twelve rows are hidden, 25 cards each, `verify-cards.sql` problems null, and every md5 below is the row's md5 in
`public.flashcard_decks`. Open book = the chapter's own bank questions the deck alone answers / the chapter's real count.

| # | Deck | category | md5 | open book |
|---|---|---|---|---|
| 1 | synonyms-and-antonyms v2 | vocab | `7fed7aee…` | 4/56 |
| 2 | idioms-and-phrases | vocab | `25db246f…` | 1/39 |
| 3 | cloze-test | vocab | `c7b124a1…` | 12/46 |
| 4 | percentage-profit-loss-and-expenditure | formula | `af77ff57…` | 36/39 |
| 5 | speed-time-and-distance | formula | `f63ce1ca…` | 25/29 |
| 6 | ratio-proportion-and-average | formula | `b0a78b45…` | 24/29 |
| 7 | time-and-work | formula | `d97a7665…` | 17/19 |
| 8 | sports | gk | `d3a9cf0c…` | 17/20 |
| 9 | current-affairs | gk | `db5c1076…` | 8/25 |
| 10 | ancient-and-medieval-history | gk | `81bbcab9…` | 25/27 |
| 11 | defence-wars-and-coast-guard | gk | `a2764d01…` | 22/27 |
| 12 | awards-books-authors-and-entertainment | gk | `7f9a75da…` | 20/20 |

What the twelve taught:

1. **Card the bank and the number takes care of itself.** The two decks built straight off the chapter's own questions
   (awards 20/20, ancient 25/27) beat every deck built from the note alone (idioms 1/39). In a `vocab` chapter this is not
   a nuance: a word deck that does not card the asked words answers almost nothing.
2. **A dated news chapter is the hardest deck in the set.** Current affairs asked 25 separate 2026 events; only 8 were
   verifiable to two sources, so only 8 were carded. That is the honest ceiling of a static deck, and the reason the
   note exists — a learner uses the deck for the institutions and reads the note for this month's news.
3. **Three of the twelve were fixed after upload, all by the gate, none by eye.** 75 English-only fronts in the formula
   decks, four one-word md5 drifts (a missing "The"), and a Roman-versus-digit drift (Agni-VI written as 5/6 in Hindi)
   were caught by the machine and by the per-card hash diff. The gate is cheaper than a re-read.
4. **The stable chapters finish in a fraction of the time.** A history or awards deck needed no web check beyond the bank;
   a current-affairs deck needed four sources for eight cards.

### 9.3 A passage chapter is a strategy deck (reading-comprehension, deck 13)

Reading comprehension asks about a passage that changes with every paper: 27 bank questions over 9 passages, every one of
them unanswerable without that day's text. So the deck cannot answer a single bank question, and its open-book column
reads **0/27** by definition — not because it is weak, but because a static card can never hold a passage.

What the deck does instead: it gives each question **type** the bank asks a method, and the coverage rule does the measuring.

| code | what the bank asks | cards |
|---|---|---|
| 101 | detail (why / when / how many) | 6 |
| 102 | main idea and title | 5 |
| 103 | assumption I and II | 5 |
| 201 | inference, vocabulary in context, tone | 9 |

Rule for the remaining passage-type chapters: count **question types covered**, not bank questions answered, and say so in
the row. Every other chapter keeps the open-book count.

## 10. What this pipeline refuses to do

- No machine translation of a finished English deck: Hindi is written with the card, not after it.
- No card invented to fill the 25th slot — a short deck of 25 is fixed by splitting a fat fact, not by padding.
- No copy of a question stem, and no “this came in the exam” claim.
- No `is_free` change outside the reviewed first-five-published-row designation, no edit to a published deck without the owner's word. Publishing itself is
  part of the loop (see §7): hidden insert, gate, publish, mark live.
