-- Replace <slug>. All our questions of one chapter (sets, mocks, official model paper) with answers.
-- Use: find the types, then the open-book test of types/short-notes.md. Never paste the result into the repo.
SELECT string_agg(k, E'\n' ORDER BY k) AS questions FROM (
  SELECT DISTINCT replace(t.slug,'icg-cgcat-','')||' | '||left(q->'question'->>'en',230)||' => '||(q->'options'->'en'->>((q->>'correct_index')::int)) AS k
  FROM public.tests t JOIN public.test_payloads p ON p.test_id=t.id, jsonb_array_elements(p.questions_json) q
  WHERE t.exam_id='icg-cgcat' AND (t.slug ~ '^icg-cgcat-<slug>-set-[0-9]+$' OR q->>'chapter'='<slug>')) z;
