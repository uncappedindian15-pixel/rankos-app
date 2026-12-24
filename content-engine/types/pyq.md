# TYPE PROMPT: Previous-year / official model paper

Never invent a previous-year question. Only text from a source that can be shown.

## Sources, honestly labelled
| source | label shown to students |
|---|---|
| Official CGCAT GD model paper | "Official Model Paper" (title and `pyq_tag`; the app adds its own `PYQ` tag, the owner wants it kept) |
| Scanned/official past paper supplied by the owner | "PYQ <year>" |
| Candidate recollection | "Memory-based <date> (unofficial)" |

ICG publishes no past papers. Sites that copy the model paper and call it "2022" are not PYQs.

## Procedure
1. Fetch or read the source; record the URL in the handover notes.
2. Keep the question and options as in the source; fix typos and reword lightly only for clear English or to leave one right answer.
   Record such changes in the plan file. Drop duplicates, unreadable and incomplete items.
3. No official key exists: solve each item independently, verify facts by search. If no option or two options
   are right, leave it out and list it for the owner.
4. Outdated facts: keep only if the stem can honestly say "(at the time of the paper)"; otherwise leave out.
5. Write the three-block bilingual solutions (core section 4). The question count may be under 100; say so.
6. Check with `sql/verify-mock.sql` after replacing the slug and the id prefix. Difficulty and letter counts follow the source paper.

## Copyright
Do not copy paid or coaching material, or their solutions. All solutions are written fresh.

## Output
Same question object as `chapter-set.md`; ids `icg-pyq-<label>-q001`; `is_published = false`.
