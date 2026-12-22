# TYPE PROMPT: Flashcard deck (25 cards per chapter)

## Purpose
Daily recall of the things that must be remembered, not understood: formulas, meanings, facts.

## Card rules
- One fact per card. Front = a question or cue with exactly one answer; back = the answer first, then at most
  one memory hook or example. Front ≤ 90 characters, back ≤ 200.
- No yes/no cards, no lists longer than 4 items, no card that gives away another card's answer.
- Order: most frequently asked first. Cover every sub-type of both chapter cards.
- Cards test the fact behind a question; do not copy question stems from the sets.
- `front` and `back` are `{ "en": "...", "hi": "..." }` (the app has a language switch). A symbol-only formula
  may be a plain string. English chapters keep the word in English; the meaning is in Hindi.

## Verification
Core section 6 for every fact. No duplicate fronts.

## Output: `flashcard_decks` row
`category` must be `formula` (maths, numerical, physics formulas), `vocab` (English) or `gk` (everything else).
`exam_id` = `icg-cgcat`, unique `slug` = `icg-<chapter-slug>-cards`, `is_published = false`.
Always set `is_published = false` (the column default is true).
`cards_json`: `[{ "front": { "en": "", "hi": "" }, "back": { "en": "", "hi": "" } }]`
