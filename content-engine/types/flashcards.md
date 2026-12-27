# TYPE PROMPT: Flashcard deck (25 cards per chapter)

Design and gates: `../../docs/ICG-FLASHCARDS-PLAN.md`. Machine gate: `../check-cards.mjs`. Read both before writing.

## Purpose
Daily spaced-recall of what must be **remembered, not understood**: formulas, values, names, dates, units,
definitions, rules and the exact traps our own questions punish. A card is the smallest true thing a student can
carry into the exam hall.

## The six laws of a card
1. **One fact per card.** If the back needs "and", it is two cards.
2. **One answer.** The front must have exactly one defensible answer inside the syllabus; no opinion, no "best".
3. **Answer first.** The back opens with the answer in its first four words, then at most one hook/example.
4. **Front asks, never tells.** Ends with `?` or `:`; never yes/no; never a statement to be judged true/false.
5. **No leakage.** No card's front contains another card's answer, and no two cards share a front or a back.
6. **Recall, not recognition.** A card must be answerable with the book closed. If it needs options, it is a question.

## Caps (hard)
| field | English | Hindi (max 1.2 × English) |
|---|---|---|
| `front` | 90 chars, **one line** | 108 |
| `back` | 200 chars, **max 2 lines** | 240 |
| `hint` | 90 chars, one line | 108 |

Deck total: 25 cards, English 1,500–5,200 characters.

## Fields
- `id`: `c01` … `c25`, unique, never reused.
- `code`: the chapter sub-type code from the task (101, 102, 201 …). Every code must appear at least twice.
- `tag`: `FORMULA` · `VALUE` · `NAME` · `DATE` · `UNIT` · `DEF` · `RULE` · `TRAP` (upper case, language-neutral).
- `front`, `back`, `hint`: `["english", "hindi"]` in the short form; they become `{"en":…, "hi":…}` on upload.
- `hint`: the memory hook or the confusion to avoid. Expected wherever a trap exists, and always on `TRAP` cards.

## Order and coverage
- Order by **how often we would ask it**, not by page order: the most-asked sub-type first, the exotic last.
- Every sub-type code of the chapter gets cards, at least 2. Spread roughly by the sub-type's share of the chapter's
  own bank questions (29-56, counted from the bank, not assumed to be 40), but never leave a code with one card.
- **Vocab decks card the bank's items first.** Word recall is item-specific: a card only answers a question if that word,
  idiom or blank choice is on it. Take the tested items from the chapter's bank (S1) before adding anything exotic;
  the idioms deck carded 25 good idioms and answered 1 of its 39 bank questions, the synonyms deck 4 of 56.
- **Fronts speak both languages.** In a `formula` or `gk` deck every front that carries an English sentence also carries
  its Hindi in `hi` — the reader's language toggle shows `front.hi`, and an English-only front is the S6 gate's "no Hindi".
  Only a `vocab` deck's front stays English (the tested word), and only a language-neutral front may mirror `en`.
- Mixed diet per deck: at least 12 **fact** cards (`DEF`/`NAME`/`VALUE`/`DATE`/`UNIT`/`FORMULA` — cold recall),
  at least 2 `TRAP` cards (the mistake our own distractors punish), and at most 15 `RULE` cards. A deck of nothing
  but rules is not recall.
- Do not make a second deck for the same chapter; 25 cards is the size.

## Language
`en` = short exam English, symbols and units standard. `hi` = natural Devanagari Hindi (NCERT style, core §5).
- Same facts, same numbers, same answer, same line count, same `**bold**` pairs.
- A front may be language-neutral (the tested English word, a symbol): then `hi` equals `en` and that is allowed.
  A `back` and a `hint` always explain in Hindi.
- English-subject chapters (`vocab`): the tested word, spelling, idiom or sentence **stays in English** inside `hi`;
  the meaning and the hint are Hindi. Nothing of the tested English is translated.
- No `$` anywhere (write ×, ÷, √, ², ³, π plainly). No literal `"` inside any string: it breaks the upload split.
- Banned: `guarantee`, `100% sure`, `every year`, `will definitely`, `as we know`, गारंटी, हर साल — and any promise
  of a question coming in the paper.

## Facts
- Ground every card in the chapter's **short note** first, then our **40 bank questions**, then one outside source
  (NCERT/official/standard dictionary). A card that contradicts the note means the note is re-researched, not ignored.
- Anything that changes with time says **"as of <Month Year>"** inside the back.
- Never card a fact on the unsafe list in `AGENT-TIPS.md`. Drop the card instead; say so in the reply.

## Before upload (S3 → S5 of the plan)
1. Answer every front blind from the card text only, then compare. Numbers recomputed with code, never in the head.
2. Attack each back: "could a good student defend the opposite?" Rewrite or cut if yes.
3. `node content-engine/check-cards.mjs /tmp/c/<chapter-slug>.json "<codes>"` → `PROBLEMS` must be empty.

## Output: `flashcard_decks` row
| column | value |
|---|---|
| `slug` | `icg-<chapter-slug>-cards` |
| `exam_id` | `icg-cgcat` |
| `title` | the chapter name exactly as in `docs/PROGRESS.md` |
| `subject` | the chapter's section from `docs/PROGRESS.md` |
| `category` | `formula` (maths, numerical, physics formulas) · `vocab` (English) · `gk` (everything else) |
| `cards_json` | the 25 expanded cards |
| `is_free` | `false` on creation; assign only through the reviewed first-five-row access rule |
| `is_published` | **`false`** — the column default is `true` |

Then `sql/verify-cards.sql` until `problems` is null, then `node content-engine/next.mjs --mark-cards <slug> draft 25 <covered>/<total> <answered>/<total>`.
