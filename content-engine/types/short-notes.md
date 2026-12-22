# TYPE PROMPT: Chapter short notes (English + Hindi)

## Purpose
The night-before revision of one chapter: everything this exam can ask from it, readable in 5-7 minutes.
If a student reads only this note, they should be able to attempt both chapter sets.

## Content
- `sections`: 4-7, ordered by how often asked. Together they cover every sub-type in both chapter cards.
  - `heading`: 2-6 words.
  - `core_concept`: 2-5 short lines separated by `\n`: rule or facts, then one solved mini-example.
  - `formulas`: exact formulas, or the fact list as one item per line (GK/English: "word = meaning").
  - `short_trick`: one honest method or hook (core section 4 rules).
  - `exam_trap`: the specific mistake and how to avoid it.
- `summary`: 3-5 lines, the last-minute list.
- Tables do not render; use "a → b" or "a = b" lines.

## Hindi (required)
Every text field is `{ "en": "...", "hi": "..." }`: `summary`, `heading`, `core_concept`, each formula,
`short_trick`, `exam_trap`. A symbol-only formula (`SI = PRT/100`) may stay a plain string.
English chapters: the words, sentences and examples stay in English; the explanation is in Hindi
(e.g. `"Obdurate = stubborn"` → hi `"Obdurate = ज़िद्दी"`).
The Hindi version must be complete, not a shortened summary.

## Verification
Solve every mini-example with code or again by hand; check every fact and formula (core section 6);
compare `en` and `hi` line by line; confirm nothing in the chapter cards is missing.

## Output: `notes` row
`slug` = `icg-<chapter-slug>-notes` (`id` is generated), `exam_id` = `icg-cgcat`, `subject`, `chapter`, `title`,
`is_published = false` (**always set it: the column default is true**), `content_json`:
```json
{
  "summary": { "en": "...", "hi": "..." },
  "sections": [
    {
      "heading": { "en": "...", "hi": "..." },
      "core_concept": { "en": "...", "hi": "..." },
      "formulas": [{ "en": "...", "hi": "..." }],
      "short_trick": { "en": "...", "hi": "..." },
      "exam_trap": { "en": "...", "hi": "..." }
    }
  ]
}
```