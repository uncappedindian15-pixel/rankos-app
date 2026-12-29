# AAI ATC tips: what was learnt while building this pipeline

Working recipes and dead ends. Add a line when you lose time on something new. No questions, answers or keys here (public repo).

## Sources (checked 2026-12-29)

- **No full AAI ATC paper is readable by our tools.** AAI publishes no paper archive. The only open partial is prepp.in's
  2025 Shift 1 page: **20 English items, 4 pages of 5, no answer key**; Part A/B rest is behind their locked test. Any
  "AAI ATC PYQ PDF" page we opened needs a login or a file gate.
- The whole numeric base is one readable third-party tagging of 13 shifts (`evidence.json` → `careerwave-13-shifts`). It states
  its own flaw: 40 of 1,560 questions have a doubtful AAI key or a broken stem. So a printed key is never followed blindly.
- The official syllabus PDF opens fine (`aai.aero/sites/default/files/examdashboard-syllabus/...`). The detailed advertisement
  PDF is "official-listed" only: qualifying marks were never verified, and no cut-off number may be quoted.

## Evidence arithmetic

- English source rows sum to **258**, the corpus has **260**; the 2 are carried as `chapter: null` and earn no slots.
- Reasoning `Miscellaneous 22` + `Approximation 4` and Quant `Other Aptitude 6` are not attributable to a chapter. They are in
  `evidence.json` and earn no slots — do not guess which chapter they belong to.
- Part B is 60 **combined** officially; per-chapter counts are 398 Physics + 382 Maths, so the tier table is right but
  `section.count` (30 each) is our pattern design. The test checks `30 × 13` only for Part A.
- A tier is priority, not slots: `linear-programming` is tier B (Dec 2023) and still gets 0 pattern slots.

## Reading a paper copy (proven 2026-12-29)

1. Open the PDF URL from `docs/AAI-ATC-PYQ-PLAN.md` §1.1 with the page fetcher; it returns the paper in chunks (~6 for 120
   items). Read every chunk before writing anything — the English section sits at the top in some cycles, at the bottom in
   others.
2. Each item gives: stem, four options, `Question ID`, `Status`, `Chosen Option`. The chosen option is a candidate's response,
   not a key. A tick/cross overlay exists in some copies; it is a reprint key and has been wrong (2022 S1 ticks two options of
   one item). Solve blind, then compare.
3. Drop, never guess: `[Image: Xn]` items (mirror, paper folding, odd figure, dice, figure series) and any stem whose right
   column is cut mid-sentence. Log the dropped `Question ID`s in the handover, one line, so the count is auditable.
4. Rebuild in exam order, own Hindi, own solutions. A recreated paper targets 120 and is accepted at 95+; the tracker row may
   therefore show fewer than 120 and that is correct.
5. Hindi in these copies is absent or OCR garbage; the official paper is bilingual, so our Hindi is written fresh, not copied.

## Figures and dated GK (policy, 2026-12-29)

- The app renders one picture per question from `image_url`; the engine, Revise, Scorecard and Admin all call
  `QuestionFigure`. AFCAT already ships figures this way, so ATC needs no app change.
- A recreated paper gets **no** image: the copies show figures as `[Image: Xn]`, so a figure item is dropped and counted.
  The skills are covered by `aai-je-atc-figure-reasoning-20`, where every picture is drawn by us from a rule
  (`data:image/svg+xml`, `viewBox`, ≤ 20,000 chars, no script, no external href), rendered and looked at before writing.
- GK: static facts first; a dated fact carries its year in the stem; a fact that changed since the paper is dropped from a
  recreated paper, never silently updated. Dated GK rows are re-checked in the week before the exam.
- `image_url` is part of the digest, so a picture change changes the fingerprint. Draw the figure, check the gate, then
  insert — the same one-way path as text.

## Slot map

- Slots are a largest-remainder allocation, then interleaved so no chapter runs in a block (a real shift mixes sub-types).
  The RC chapter's 2 slots may land apart; each stem carries its own passage, so that is fine in the app.
- Answer letters come from `letters(seed, n)` in `lib.mjs`. They are balanced, not three in a row, and the TASK prints them.
  Never reshuffle after writing: the gate compares the stored sequence with the same seed.

## The gate (`check-pyq.mjs`)

- It reads the registry from `src/core/syllabi.js`, so run it from the repo root.
- Caps: `short_trick` 180, `detailed` 450, `exam_trap` 220 chars, both languages; the trick must **end** with the answer letter.
- Number parity is checked on **digits**, in the question **and in every solution block**: `2 kg` in English needs `2` in
  Hindi. A fake Hindi line with no digits fails.
- Duplicate detector: token Jaccard ≥ 0.6, tokens shorter than 3 characters ignored, numbers kept. It reports a capped list.
- Product rules come from `products()`: a 120-question file against a 20-question bank fails on count, id prefix and subject.

## The digest recipe (validated)

`check-pyq.mjs` and `aatc/sql/verify.sql` compute the same **digest**: md5 per question of 18 fields joined with `chr(1)`,
options joined with `chr(2)`, then md5 of the lines joined with a newline. `image_url` is the 18th field (appended), so a
picture change changes the fingerprint.

Proved equal in JS, Python and Postgres twice on 2-question fixtures:

- text only: `06ca48896aa4fd7d13c671e702d8e854`
- with a `data:image/svg+xml` figure: per-question `a9cf0ccd4895f8f67c5682a3796e796b`,
  `cf674fddbe2548761bfb758e9872345a`; digest `1c7d353c50fa89a935f9b4302f34ebf5` (re-checked 2026-12-29 after the recipe
  gained `image_url`; the SQL result matched the JS result exactly, on both the digest and the per-question list).

- **Never compare a whole-payload md5 with the database.** `jsonb` prints keys in its own order, so `md5(questions_json::text)`
  can never equal `JSON.stringify` locally. The field-wise digest is the only thing that matches.
- On a mismatch, ask the DB for the per-question md5 list and diff it against the local list: it names the one row that drifted.

## Supabase

- One heavy query at a time; long results lose their middle.
- A 120-question payload does not fit one connector call: `insert.sql` is 1 + 6 statements (create, then one section each),
  and each step refuses to append if the stored length is not the expected offset.
- `is_published` is written `false` explicitly. `publish.sql` publishes exactly one slug, and only when the payload length is
  complete and matches the content type (120 / 20).

## Repo habits

- Fresh sandbox: `npm ci --no-audit --no-fund` before `npm test` / `npx eslint .`.
- `aatc-next.mjs` prints core.md, exam.md, types/pyq.md and every subject prompt. For the task only:
  `node content-engine/aatc-next.mjs | grep -A45 "## TASK"`.
- The driver writes exactly one file (`docs/AAI-ATC-PROGRESS.md`); a test enforces it.
