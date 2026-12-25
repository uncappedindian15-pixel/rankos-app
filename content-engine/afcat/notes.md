# AFCAT Chapter-Wise Short Notes — World-Class Content Charter

Separate from ICG (`icg-cgcat`). Every AFCAT chapter gets **one razor-sharp bilingual note** (`slug = afcat-<chapter-slug>-notes`, `exam_id = 'afcat'`, `is_published = false` draft until owner publishes).

**Promise to the aspirant:** *5–6 minutes on a phone → attempt all 4 chapter sets (80 Q) and full mocks with clarity, speed, and zero silly mistakes.*

A great note is **not** a mini textbook. It is the **shortest accurate document** after which a candidate can recognise every question pattern in this chapter, apply the fastest safe method, and dodge every examiner trap.

---

## The 7 Non-Negotiable Laws

1. **Pattern first.** Every section exists because AFCAT asks that question type (mapped to `must_cover` codes in `notes-plan.json`). If zero questions can be framed from a sentence, delete it.
2. **Recognise → Method → Trap.** Inside every section: how to spot the question in 3 seconds, the exact rule/formula/contrast, and the exact distractor that steals marks (`+3 / −1` makes one trap cost **4 marks**!).
3. **Contrast beats prose.** Confusable facts, pairs, formulas, prefixes, treaties, and rules always sit side by side in a **table**, never buried in separate paragraphs.
4. **One idea per line.** No paragraph longer than 2 lines on a 360 px phone. Key terms in `**bold**` (paired cleanly, never `*italic*`, aim for at most 2 bold phrases per line).
5. **Every claim proved.** Every numerical example and quick check is **computed by code**. Every fact is confirmed in a primary source (NCERT, Constitution text, PIB, MoD, IAF, ISRO, RBI, ICC, standard dictionary). Anything that can change carries `"as of <Month YYYY>"`.
6. **Fresh, natural bilingual parity.** `en` is crisp simple English. `hi` is **written fresh in natural Devanagari Hindi** (never word-for-word machine translation). Every number, line count, and fact matches 1:1 on both sides. Tested English words, idioms, sentences, proper nouns, formulas, and units stay in English.
7. **Zero fluff (10% cut pass).** Delete "as we know", "very important", "comes every year", "100% expected", history filler, and redundant examples. Whole English note stays between **3,500 and 7,000 characters**.

---

## Exact JSON Schema (`notes.content_json`)

Rendered directly by `src/features/study/NoteBody.jsx`. Every text field is `{ "en": "...", "hi": "..." }` (or shorthand `["en", "hi"]` inside input drafts, expanded automatically by `check-note.mjs`). Symbol-only formula strings may be plain strings.

```json
{
  "estimated_read_mins": 5,
  "exam_lens": { "en": "...", "hi": "..." },
  "summary": { "en": "...", "hi": "..." },
  "sections": [
    {
      "heading": { "en": "2–6 word type title", "hi": "शीर्षक" },
      "evidence": "official | afcat | syllabus",
      "covers": [101, 102],
      "core_concept": { "en": "...", "hi": "..." },
      "table": {
        "head": [{ "en": "...", "hi": "..." }],
        "rows": [[{ "en": "...", "hi": "..." }]]
      },
      "image_url": "data:image/svg+xml;base64,... (optional — no newlines)",
      "diagram_caption": { "en": "...", "hi": "..." },
      "formulas": [{ "en": "...", "hi": "..." }],
      "example": { "q": { "en": "...", "hi": "..." }, "a": { "en": "...", "hi": "..." } },
      "short_trick": { "en": "...", "hi": "..." },
      "exam_trap": { "en": "...", "hi": "..." }
    }
  ],
  "quick_check": [
    { "q": { "en": "...", "hi": "..." }, "a": { "en": "...", "hi": "..." } }
  ],
  "chapter_slug": "<slug>",
  "checked_on": "YYYY-MM-DD",
  "sources": "https://... https://..."
}
```

### Hard Field Budgets (English chars; Hindi allows up to `1.2×`)

| Field | Limit | Purpose |
|---|---|---|
| `estimated_read_mins` | `4–7` (int) | Realistic phone reading time |
| `exam_lens` | `<= 280` | Real `evidence.json` counts + question look + first action |
| `summary` | `<= 450` | **30-Second Revision** — 4–5 highest-yield lines |
| `sections` | `4–6` | Ordered most-asked first; covers **100%** of `must_cover` codes |
| `heading` | `<= 50` | The question type or core idea |
| `core_concept` | `<= 460` | One crisp idea per line (`\n`) |
| `table` | `2–4` cols, `2–10` rows, `<= 65`/cell | Confusable pairs, timelines, rules side by side |
| `formulas` | `1–8` items, `<= 130`/item | Must-remember lines (plain Unicode: `×, ÷, √, ², ³, π, ½, ≤, ≥`; **no `$`**) |
| `image_url` | optional base64 SVG / PNG / HTTPS | Self-drawn crisp vector diagram (white bg, readable at 260 px max height, **no `\n`**) |
| `example` | `q <= 220`, `a <= 300` | Fresh solved AFCAT-level question worked in 2–4 lines (**never copied from our sets/mocks**) |
| `short_trick` | `<= 240` | Fastest **always-true** method or honest hook with its exact condition |
| `exam_trap` | `<= 240` | Exact wrong option students pick + the check that stops it |
| `quick_check` | `5–6` items, `q <= 180`, `a <= 180` | Active-recall self-test across sections (at least 1 on the #1 trap; answer first, short reason) |
| Whole note (`en`) | `3,500–7,000` | Tight, complete, zero fluff |

---

## Subject-Specific Playbooks (Zero Compromise)

### 1. General Awareness (14 chapters)
- **Tables & timelines, never essays.** Every confusable neighbour sits in the same row group (e.g. `Article 352 / 356 / 360`, `Ryotwari / Mahalwari / Permanent`, `INS Mahe / Malvan / Mangrol`, `Dharma Guardian / Veer Guardian`).
- **Minimum 2 tables** per note (enforced by `check-note.mjs`).
- **Statement/Match readiness:** AFCAT 2026 asks 7–12/25 statement, match, or assertion-reason items. Include exact **year, venue, parent body, class, or river** so half-true statements fail immediately.
- **Dated facts (`dated_facts: true`):** Any line mentioning an office holder, champion, exercise edition, mission status, rate, or rank MUST carry **`as of <Month YYYY>`**. Check against two independent sources or one official release (PIB, MoD, IAF, ISRO, RBI, ICC) on the day of writing, and recheck in the week before exam day.
- **Never cite** memory-based rumour lists or unannounced dates.

### 2. Verbal Ability in English (13 chapters)
- **Keep tested English in English on BOTH sides (`en` and `hi`).** Hindi explains meaning, root, tone, or grammar rule; never translate the tested word, idiom, error sentence, or example choice away.
- **Vocabulary / OWS / Homonyms:** Group by root/theme (`bene-`, `-cide`, `-cracy`, `-logy`), then show `word = meaning` + closest look-alike neighbour. Put an **unknown-word guessing method** (prefix/root/tone) before lists.
- **Grammar / Sentence Completion / Transformation:** Format every rule as **`Signal → Rule → ✓ Right / ✗ Wrong`**. Explicitly note when `"No error"` or `"No improvement"` is valid.
- **RC / Cloze / PQRS:** Teach **repeatable steps** (pronoun links, connectors, tone filter, scope traps, literal-meaning rejection) rather than random passages.

### 3. Numerical Ability & Reasoning (19 chapters)
- **1 section = 1 question type.** Line 1 tells the student how to recognise the type.
- **Minimum 3 worked `example`s** for quantitative chapters (`min_examples: 3` in `notes-plan.json`), computed by Python/Node code with clean AFCAT-style numbers.
- **Always name the base** (`% of CP`, not SP; `downstream = b + s`; `back rank = N − front + 1`; `both hands move` in clocks).
- **Mandatory trap box** covering the classic `-1` penalty mistake (middle step as option, unit mismatch `km/h ↔ m/s`, `CI` vs `SI`, `BODMAS` after sign swap, off-by-one calendar/ranking).
- **Tricks must be tested on 3 cases.** Never publish a shortcut without stating its exact validity condition.

### 4. Military Aptitude Test (12 chapters — Non-Verbal)
- **Visual-first clarity:** Chapters flagged `requires_diagram: true` should include at least one **programmatically generated base64 SVG diagram** (`image_url` + `diagram_caption`) — clean black/navy/emerald/crimson strokes on `#ffffff`, legible at 260 px height, zero copied artwork.
- **Words-alone fallback:** Even if a student skims text only, every rule (opposite faces of dice, open-net pairs, `90° CW/ACW` rotation, vertical mirror vs horizontal water reflection, dot-situation inclusion/exclusion, triangle-counting formula) MUST be crystal clear in words.
- **Distractor-breaking checklist:** Explain how wrong options break **one single part** of the rule (mirrored instead of rotated, right arrow wrong corner, adjacent face mistaken for opposite).

---

## Weak vs World-Class (Same Concept)

**Weak (fails gate):**
> *"Article 352, 356 and 360 are very important emergency provisions that come every year in AFCAT. Remember them well for your exam."*

**World-Class (passes 95+/100):**
> **Table:** `Article | Type | Trigger | Max Life`
> `352 | National | War, external aggression, **armed rebellion** | Unlimited (6m renew)`
> `356 | State (President's Rule) | Failure of constitutional machinery | 3 years`
> `360 | Financial | Threat to credit / financial stability | **Never used**`
> **Short trick:** `+4 step`: `352 → 356 → 360`.
> **Exam trap:** 44th Amendment (1978) replaced "internal disturbance" with **"armed rebellion"** in Art. 352 — options still bait the old phrase!

---

## 100-Point Quality Rubric (`check-note.mjs`)

| Pillar | Points | Pass Rule |
|---|---|---|
| Syllabus coverage (`must_cover` codes) | 25 | 100% of chapter codes mapped to `sections[].covers` |
| Examples, tables & diagrams | 20 | Meets chapter `min_examples`, `min_tables`, and valid SVG if provided |
| Bilingual & numeric parity | 20 | Devanagari in all required `hi` fields, exact line & number match, zero Hindi in `en` |
| Clarity & phone readability | 15 | Every field inside char budget, whole note `3,500–7,000` chars, short lines |
| Traps, tricks & active recall | 10 | Every section has `short_trick` + `exam_trap`, `5–6` `quick_check` items |
| Evidence, sources & freshness | 10 | Valid `evidence`, `checked_on`, `>=1` HTTPS source URL, dated GA tagged `"as of <Month YYYY>"` |

**Publish bar:** `0` hard errors (`OK`) + **Score ≥ 90/100** + **Open-book test passed** (`≥ 90%` on rule/fact chapters; every question type + `≥ 55%` facts on open vocab/CA lists).

---

## 8-Step Agent Loop (`afcat notes`)

1. **Pick chapter:** `node content-engine/afcat/notes-next.mjs` (or `notes-next.mjs <slug>`). Order is Blueprint Tier `A (19) → B (22) → C (8) → S (9)`.
2. **Pull existing AFCAT questions:** Run `content-engine/afcat/sql/notes-questions.sql` for `<slug>` (gets all sets + mocks matching this chapter). Keep raw output in `/tmp/afcat/notes/` — **never commit questions to Git**.
3. **Research & verify:** NCERT / Constitution / PIB / MoD / IAF / ISRO / RBI / standard dictionary. Save real HTTPS URLs for `sources`. Compute every number/example/shortcut with code.
4. **Draft outside repo:** Write `/tmp/afcat/notes/<slug>.json` (short `["en","hi"]` form or full `{en,hi}` form). For `requires_diagram` chapters, generate SVG programmatically with no newlines and attach `image_url`.
5. **Automated gate + plagiarism check:**
   ```bash
   node content-engine/afcat/check-note.mjs /tmp/afcat/notes/<slug>.json --bank /tmp/afcat/notes/<slug>.bank.json --sql
   ```
   Fix until `PROBLEMS` is empty (`OK`), `Score >= 90/100`, and zero copied stems.
6. **Open-book test & 10% cut pass:** Answer the chapter's real AFCAT bank using **only** the note. Record `answered/total`. Read `hi` alone like a Hindi-medium student. Read the last section side by side with the first (same rigor!).
7. **Upload hidden draft & DB verify:** Run the emitted `/tmp/afcat/notes/<slug>.insert.sql` (`is_published = false` explicitly!). Check `md5(content_json::text)` equals `check-note.mjs` output. Run `content-engine/afcat/sql/verify-notes.sql` → `problems = null` and inspect `english_words`.
8. **Track & report:**
   ```bash
   node content-engine/afcat/notes-next.mjs --mark <slug> draft <answered/total>
   ```
   Commit only `docs/AFCAT-PROGRESS.md` metadata. Never touch ICG files. Report in Hinglish: chapter, tier, `is_free`, score, `open_book`, `md5` match, verifier status, any dated caveat, and next chapter.

---

## `is_free` Access Rule

Matches `src/core/pass.js` and `ExamWorkspace.jsx` (`"First 5 chapters' notes free"`):
- `is_free = true` **only** for registry chapters `#1–#5`:
  1. `indian-polity-constitution`
  2. `indian-geography`
  3. `indian-history`
  4. `indian-economy`
  5. `physics-in-everyday-life`
- `#6–#58`: `is_free = false` (RankVolt Pass).
- `is_published`: **always `false`** on insert/draft update (column default in Postgres is `true`!). Owner publishes after review.
