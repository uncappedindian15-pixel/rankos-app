-- Replace <slug>. Everything the chapter already has, to ground its flashcard deck (S1 of docs/ICG-FLASHCARDS-PLAN.md).
-- Part A: our questions of the chapter with the key (sets, mocks, official model paper) — what is asked, and which
--   three mistakes the options punish (that is where the TRAP cards come from).
-- Part B: the stored short note of the same chapter — headings, one-line trick and trap — so no card contradicts it.
-- Run the two parts one at a time; never paste the result into the repo.

-- Part A: questions with answers, 200 characters each.
SELECT string_agg(k, E'\n' ORDER BY k) AS questions FROM (
  SELECT DISTINCT replace(t.slug,'icg-cgcat-','')||' | '||left(q->'question'->>'en',200)
    ||' => '||(q->'options'->'en'->>((q->>'correct_index')::int)) AS k
  FROM public.tests t JOIN public.test_payloads p ON p.test_id=t.id, jsonb_array_elements(p.questions_json) q
  WHERE t.exam_id='icg-cgcat' AND (t.slug ~ '^icg-cgcat-<slug>-set-[0-9]+$' OR q->>'chapter'='<slug>')) z;

-- Part B: the chapter's short note, structure only (the deck is the recall layer of this note).
SELECT s.i, s.x->'heading'->>'en' AS heading, s.x->>'evidence' AS evidence,
  s.x->'covers' AS codes, left(s.x->'short_trick'->>'en',160) AS trick, left(s.x->'exam_trap'->>'en',160) AS trap
FROM public.notes n, jsonb_array_elements(n.content_json->'sections') WITH ORDINALITY s(x,i)
WHERE n.slug='icg-cgcat-<slug>-notes' ORDER BY s.i;
-- Extra (only if the deck's freeze is in doubt): the note's core concepts, one section at a time.
-- SELECT left(x->'core_concept'->>'en',400) FROM public.notes, jsonb_array_elements(content_json->'sections') x
-- WHERE slug='icg-cgcat-<slug>-notes';
