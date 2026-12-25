# Agent tips: what earlier sessions learnt

Working recipes and dead ends. Add a line when you lose time on something new. No questions, answers or keys here (public repo).

## Database (Supabase connector)
- Find the RankOS project with the connector's project list, then use `execute_query`. Slugs (`icg-cgcat-…`) are the identity.
- **502 / `provider_unavailable`** happens now and then. A SELECT: run it again. An INSERT or UPDATE: first check if the row is there.
- One heavy query at a time. Long results lose their middle. What fits in one call: question + answer about 96 rows;
  with the English solution about 33; both languages with full solutions about 6.
- `sql/notes-questions.sql` fits one chapter per call. Reading Comprehension: use `right(question,170)`, since every stem repeats its passage.
  Cloze: one query for options and answers, a second for the DISTINCT passages.
- `q->>'chapter'` = slug finds only mock and model paper items, not chapter sets; `notes-questions.sql` handles both.
- `insert-notes.sql` turns every list of exactly two plain strings into `{en,hi}`: never leave another list like that.
- SVG notes: the connector refuses a whole 18 KB note in one statement, so upload it in pieces (base row, then one
  `jsonb_set('{sections}', sections || $j$[...]$j$)` per section, then `quick_check`). md5 catches every slip.
- Dollar-quoted strings do **not** process escapes: `\n` inside `$j$...$j$` is a literal backslash-n, which silently
  changes an SVG (and the md5). Write the SVG on one line, or use a real newline in the statement.
- `encode(convert_to(svg,'UTF8'),'base64')` keeps long data URIs out of the prompt, but Postgres wraps its base64 at 76
  characters with newlines: always `replace(encode(...), chr(10), '')` before prefixing `data:image/svg+xml;base64,`.
- A chunked upload stores the **source** shapes, so md5 will not match until two fixes land: add `chapter_slug`, and turn
  every two-string list into `{en,hi}` (`check-note` does that with `expand`, and its md5 is over the expanded note).
  Cheapest repair: one `DO`-less statement that creates `pg_temp.afcat_expand(jsonb)` (array of 2 strings -> `{en,hi}`,
  recursing into arrays and objects) and then updates the row with it, `RETURNING md5(content_json::text)`.
- `INSERT INTO public.notes` needs `exam_id = 'afcat'`: without it the row fails `23502` on `exam_id`.
- After expansion `summary` and `exam_lens` are `{en,hi}` objects, not arrays: `jsonb_array_elements(content_json->'summary')`
  fails `22023 cannot extract elements from an object`. Read them with `->>'hi'`, and use `jsonb_typeof` when a path may be either.
- The `--bank` guard compares word overlap, not numbers: an example that reuses a bank stem's wording ("Find the difference
  between the compound interest and the simple interest on ...") trips 85% even with different figures. Reframe it
  ("On a sum lent at 10 per cent, the compound interest ... exceeds the simple interest by 40").
- `jsonb_set` on a `formulas` path replaces the whole list. To add: `(content_json#>'{sections,N,formulas}') || $j$[...]$j$::jsonb`.
- `is_published` defaults to **true** in `notes` and `flashcard_decks`: always write `false`.
- Phones cache notes by `id@version`: every edit of a published note needs `version = version + 1`.
- In `verify.sql` keep the similarity threshold at 0.5 or higher; 0.42 floods the output.
- Chapter slug to remember: `modern-history-and-freedom-movement`.

## Repo
- Fresh sandbox: `npm ci --no-audit --no-fund` before `npm test` (else `vitest: not found`). Before a PR: `npx eslint .`, `npm test`, `npm run build`.
- `next.mjs mock` and `next.mjs notes` print a lot. Read it once; for the tasks only: `grep -A24 "## TASK"`.
- PR: push, `gh pr create --base main`, wait 8 s, `gh pr checks --watch --interval 5`, `gh pr merge <n> --merge`.
- `pkill -f "<text>"` also matches its own shell and ends the call. Use the process tool, or `pkill -f "[v]ite --port"`.

## Notes: the loop that worked
1. `next.mjs notes 4` → our questions of the chapter → group by type → web research (official or NCERT; two sources for anything that changes).
2. Write the short form to `/tmp/n/<chapter-slug>.json` → `check-note.mjs` → compute every sum with code → open-book test → fix gaps.
3. Look at both languages at 360 px (below) → insert hidden → compare md5 → `verify-notes.sql` → `--mark-notes`.
- `/tmp` does not survive the session: insert each note as soon as it is finished.
- Finished notes score 90%+ in rule and fact chapters; word chapters (synonyms, cloze, idioms) 60-78%, which is allowed.
- The AFCAT 2026 trend numbers are always called AFCAT, never CGCAT. No topic-wise analysis of real CGCAT papers exists.
- To see the bar: read one stored note first, e.g. `icg-cgcat-time-and-work-notes` or `icg-cgcat-light-notes`.

## Flashcards: the loop that worked
1. `next.mjs cards 4` → `sql/cards-questions.sql` (our 40 questions with keys) → the chapter's stored short note (Part B of the
   same file) → one outside source. Cards are the recall layer of that note: no contradiction, ever.
2. Card the words/facts that appear in **our own two sets** first — they carry the open-book number. Model-paper and mock items
   after that. A pilot deck went from 13/40 to 24/40 by swapping six mock-only words for set words; the fact count did not change.
3. Write the short form to `/tmp/c/<slug>.json`, then `check-cards.mjs /tmp/c/<slug>.json "<codes>"`. It prints the md5 the row
   must have; PROBLEMS must be empty. `*.deck.json` stays in `/tmp`.
4. Insert with `sql/insert-cards.sql`, compare the md5, then `sql/verify-cards.sql`, then `--mark-cards <slug> draft 25 <codes> <open>`.

## Flashcard gotchas (paid for already)
- **The Hindi toggle reads `front.hi`, not the back.** Three formula decks went in with English-only fronts, looked fine in the
  deck file, and failed the S6 gate on every card. `check-cards.mjs` and `sql/verify-cards.sql` now share one rule: a `vocab`
  front may stay English, a `formula`/`gk` front must be asked in Hindi too, a back/hint always explains in Hindi.
- **A current-affairs deck is not a news list.** The chapter's bank asks 25 dated 2026 items; a deck of institutions and
  schemes answered 8 of them. Card the bank's own news items, but each one needs two dated sources before it earns a card —
  the sports and current-affairs decks were built only on items checked against PIB, the service's own release or Wikipedia.
- **The open-book column is a count, so count the bank.** Chapters carry 29-56 questions, not 40; the old `/40` rows were an
  assumption, and a vocab deck scores only the items it actually cards (idioms 1/39).
- **Never type a deck with `\n` inside a write_file string.** The file ends up with a literal backslash-n, jsonb turns it into a
  real newline, and the md5 never matches while every card looks right. Write decks with `python3 - <<'PY'` and `json.dump`
  (a Python `"\n"` becomes a correct JSON escape). Compare the md5 with the row before moving on.
- An insert payload is retyped by hand, so one word can drift (a missing "The" cost a full diff). When the md5 differs, ask the
  DB for `left(md5(front_en|back_en|hint_en|back_hi),8)` per card and compare with the same hash computed locally: it names the
  one card that differs in a single call.
- The open-book count is judged against the chapter's **40 set questions** pulled with `left(question,90)`; a rule card that the
  student could apply counts, a card that only hints at the method does not. Be conservative — a padded number is a lie.
- `flashcard_decks` is unique on **(exam_id, slug)**, not on slug: `ON CONFLICT (slug)` fails with `42P10`.
- In `verify-cards.sql` the `k` CTE must carry `d.codes AS codes`; a branch that reads the task codes from `k` dies with
  `42703 column "codes" does not exist`.
- A live deck can still look invisible in the app: `fetchDecks` cached the deck list in IndexedDB and served a cached
  **empty** list forever (v1). Since 24 Dec 2026 it refuses to cache an empty list, ignores a cache older than 15
  minutes, and the cache version is v2. If a published deck does not show, clear the offline cache once before blaming
  the row.
- `is_published` defaults to **true** here too: always write `false`, gate the hidden row, then publish it
  (`UPDATE flashcard_decks SET is_published = true WHERE slug = ...`) and mark the tracker row `live`. The admin
  studio has no publish button (owner, 24 Dec 2026).
- The app reads `front`, `back`, `hint`, `tag` and ignores `id`/`code`. Progress is keyed by deck slug + card index, so keep
  the card order stable after upload, or a student's mastered count shifts.
- Hindi rule differs from notes: a front may be language-neutral (the tested English word, a formula) — `hi` = `en` there.
  A back or a hint must always explain in Hindi.
- Time-sensitive words: the gate looks for `as of`, `currently`, `at present`, `nowadays`, `today`. Do not write `present`
  casually in a back — "present everywhere" reads as a dated claim to the checker.

## Screenshots of a note at phone width
- `@sparticuz/chromium` alone fails (`libnspr4.so` missing). In a folder outside the repo:
  `npm i @sparticuz/chromium playwright-core`; unpack `bin/al2023.tar.br` (Node `zlib.brotliDecompressSync`, then `tar`) into `/tmp/al`
  and `bin/chromium.br` to `/tmp/al/chromium` (chmod 755); run with `LD_LIBRARY_PATH=/tmp/al/lib`.
- Launch args: `--no-sandbox --disable-gpu --disable-software-rasterizer`. `--single-process --no-zygote` crashes.
- Preview page: a temporary folder in the repo (delete it afterwards) that renders `src/features/study/NoteBody.jsx`
  (props `note`, `lang`, `hideTricks`) with `index.css`, `src/design-system/soft-ui.css`, `data-theme` on `<html>` and the Devanagari font.
- Check: no sideways overflow, no table cell over 2 lines, no block over 6 lines.

## Sources that conflict or do not work
- Leave out: INS Aridhaman commissioning date; earlier years without a Khel Ratna; Modi as 14th or 15th PM; Agni-5 range;
  Gaganyaan G1 date (none announced as of 18 Dec 2026); Chandrayaan-4 year.
- The Lok Sabha maximum is not a static fact after the 107th Amendment Act, 2026.
- The official `/cgcat/mqp` page and its PDFs return HTTP 500 to `fetch_page`; mirror copies are under
  `files.freshersnow.com/wp-content/uploads/2023/01/` (GD, Mechanical, Electrical-Electronics).
- Searches for free recollections of the 2025 CGCAT exams found nothing usable. NCERT PDFs (`ncert.nic.in/textbook/pdf/…`) do open.
