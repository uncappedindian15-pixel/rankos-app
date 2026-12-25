-- AFCAT chapter question puller for note research and open-book testing. Read only.
-- Replace <slug> (e.g. defence-knowledge). Never commit the output to the repo (public).
SELECT string_agg(line, E'\n' ORDER BY line) AS questions
FROM (
  SELECT DISTINCT
    replace(t.slug, 'afcat-', '') || ' | ' ||
    COALESCE(q->>'id', '') || ' | ' ||
    left(q->'question'->>'en', 240) || ' => ' ||
    COALESCE(q->'options'->'en'->>((q->>'correct_index')::int), '') AS line
  FROM public.tests t
  JOIN public.test_payloads p ON p.test_id = t.id,
       jsonb_array_elements(p.questions_json) q
  WHERE t.exam_id = 'afcat'
    AND (
      t.slug ~ '^afcat-<slug>-set-[0-9]+$'
      OR q->>'chapter' = '<slug>'
      OR q->>'chapter_slug' = '<slug>'
    )
) z;
