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
