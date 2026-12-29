# AAI ATC tips: what was learnt while building this pipeline

Working recipes and dead ends. Add a line when you lose time on something new. No questions, answers or keys here (public repo).

## Sources (checked 2026-12-29)

- **Every shift 2021-2025 has a readable question-paper PDF copy** (13 of them, `docs/AAI-ATC-PYQ-PLAN.md` §1.1). Five were
  opened and parsed on 2026-12-29: 2021 S1, 2022 S1, 2023 Feb S1, 2023 Dec S1, 2025 S1. AAI publishes no archive; these are
  reprints, so figures arrive as `[Image: Xn]` placeholders and the printed ticks are a reprint key, not AAI's.
- The copies are readable but never complete: figure items are dropped, 2023 Feb cuts the right-hand column, Hindi is absent
  or OCR-garbage. A recreated paper therefore lands near 95-110 of 120 and prints its real count.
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

## Writing a recreated paper: one section at a time

A 120-item paper is never written or gated in one pass. Work section by section, in the app's canonical order
(English 20 → Reasoning 15 → Quant 15 → GK 10 → Physics 30 → Maths 30), and keep every section file outside the repo.

1. `node content-engine/aatc-next.mjs` prints the paper's `source id`, PDF and read state. Open the PDF, not a memory.
2. Build the section as `.aatc-staging/<slug>.<section>.json`; ids stay global (`q001`..`q120`), so English starts at `q001`,
   Reasoning at `q021`, GK at `q051`, Physics at `q061`, Maths at `q091`.
3. `node content-engine/check-pyq.mjs .aatc-staging/<slug>.<section>.json <slug> --section <section>` — the gate checks that
   slice only (its count, its ids offset, its chapters) and prints a **section** digest. The whole-paper digest appears only
   when all six sections are gated together or when `verify.sql` runs on the stored payload.
4. Insert with `insert.sql` step 2, one section at a time, in order, with `<OFFSET>` = items already stored. The statement
   refuses an out-of-order or duplicated section, so the paper cannot be half-scrambled.

Two rules that keep a recreated paper faithful:

- **Answer letters are seeded, so options get permuted.** `letters(slug+section, n)` fixes the key before writing; place the
  correct option on that letter and keep the wording exactly as printed. Option order is ours, wording is the paper's.
- **A comprehension passage repeats in every question.** The schema has no passage field, so each RC item carries
  `Read the passage ...` + the passage + `Question: ...`; the gate compares only the part after `Question:` for duplicates.
- Text-only aids: a stem whose correct option is naturally much longer warns instead of failing, and that is honest — the
  paper's wording is not ours to shorten.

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

### A section is big; step 2 appends, so feed it in chunks

`insert.sql` step 2 refuses a half section only when the row count is wrong: it appends `cfg.d` at
`jsonb_array_length(questions_json) = cfg.off`. Set `off` to the stored length and `n` to the chunk you are sending, and a
20-item English block with the RC passage repeated five times can go in two halves. The section ids still come out
`q001…q020`, and `total_questions` still ends at the true count.

### After inserting, digest Postgres itself — and diff per question when it disagrees

A whole-section digest mismatch tells you nothing about *which* item drifted. Print `md5(fp) ORDER BY ord` for the section
from Postgres, compute the same list from the staged file, and compare: 19 of 20 matched and one line differed, which
pointed straight at a single re-typed field. One hand-typed Hindi word here had the Urdu `ں` (U+06BA) inside `तरलوں`
instead of Devanagari `ों` — same length, same look, different bytes. The gate now rejects any Hindi field carrying
Arabic/Urdu-range characters, so a mixed-script typo cannot ship again.

### A section that dropped items does not start where the blueprint says

The blueprint gives English 20, Reasoning 15, Quant 15, GK 10, and the gate derives a section's first id from those
counts. Once a paper drops items (here three unreadable Quant items), the running total is 47 and GK really starts at
`q048`, not `q051`. Pass the real count: `check-pyq.mjs <file> <slug> --section gk --offset 47`, and set the same `off`
in `insert.sql` step 2. `sections_meta` must then carry the true counts too, or `verify.sql` will map every later item
to the wrong section.

### A slice may lose up to a quarter of its items, no more

Whole-paper mode already allowed 95 of 120; sliced mode now applies the same rule per section (`ceil(0.75 × count)`),
so a 15-slot section gates clean at 12 with the shortfall reported. Below that floor the gate stops: a paper missing more
than a quarter of a real section is not a recreation any more.

### Same instruction, different options is not a duplicate

Two classification or symbol-counting items can share a printed instruction word for word while their option sets carry
all the content. Near-duplicate detection now compares both the stem body and the option set, and only reports a pair
when both overlap; otherwise every such paper would look self-plagiarised.

### Before writing, check that the copy is text-complete for both parts

A paper PDF can look readable and still lose everything after a page: the 14 Jul 2025 Shift 1 copy returns text up to
printed page 15 (end of Part A) and nothing for Physics or Mathematics, and a second copy of the same paper prints the
Mathematics stems as empty lines because the formulas were images. Fetch the PDF, list which section headings come back
with text, and only then decide how much of the paper is writable. A half paper is not a recreation; it is a section set
wearing a paper's title.

### Postgres has no `jsonb_object_length`, and `generate_subscripts` refuses jsonb

Two shapes in the templates failed against the live database on 2026-12-29 and are now fixed in place:
`jsonb_array_length(x) = 15` on an object built by `jsonb_build_object` errors with "cannot get array length of a
non-array", so count keys with `(SELECT count(*) FROM jsonb_object_keys(x)) = 10`; and `generate_subscripts(q->'options'
->'hi', 1)` errors with "function generate_subscripts(jsonb, integer) does not exist", so walk the array with
`jsonb_array_elements_text(...) WITH ORDINALITY` and index the other language with `->>((i - 1)::int)`.

### A floor is a share of what the copy carries, not of the blueprint

The section floor first measured every slice against the paper's planned size, which turned a faithfully written section
into a failure whenever the copy itself was short: a 15-item section whose PDF lost four items cannot supply twelve, and
75% of fifteen forbade writing the eleven the copy has. `check-pyq.mjs` now takes `--lost` (a bare count for a section
slice, `id=n` pairs for a whole paper), moves the floor to 75% of what remains, and prints the loss it was told about. The
count is a claim about the source, so the dropped printed item ids are listed in the plan beside it — a gate that can be
quietly relaxed is worse than no gate.
