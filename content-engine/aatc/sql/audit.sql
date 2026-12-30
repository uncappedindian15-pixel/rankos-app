-- Whole-bank audit for AAI JE (ATC). Read only. Run before a publish batch.
-- Expect: dup_ids 0, bad_pyq 0, missing_hindi 0, figure_rows 0, and the section shape 10/15/14/16/30/30 on every paper.
WITH a AS (
  SELECT t.slug, t.content_type, t.is_published, t.total_questions, q, ord
  FROM public.tests t
  JOIN public.test_payloads p ON p.test_id = t.id,
  jsonb_array_elements(p.questions_json) WITH ORDINALITY AS x(q, ord)
  WHERE t.exam_id = 'aai-je-atc')
SELECT
  (SELECT count(*) FROM public.tests WHERE exam_id = 'aai-je-atc') AS products,
  (SELECT count(*) FROM public.tests WHERE exam_id = 'aai-je-atc' AND is_published) AS published,
  (SELECT count(*) FROM a) AS questions,
  (SELECT count(*) - count(DISTINCT q->>'id') FROM a) AS dup_ids,
  (SELECT count(*) FROM a WHERE (q->>'pyq_tag') LIKE 'PYQ %' AND coalesce(q->>'source', '') = '') AS bad_pyq,
  (SELECT count(*) FROM a WHERE coalesce(q->'question'->>'hi', '') = '') AS missing_hindi,
  (SELECT count(*) FROM a WHERE q::text LIKE '%<svg%' OR q->>'figure' IS NOT NULL) AS figure_rows,
  (SELECT string_agg(slug || ' ' || total_questions || ' vs ' || actual, '; ' ORDER BY slug) FROM (
     SELECT t.slug, t.total_questions,
       (SELECT jsonb_array_length(p.questions_json) FROM public.test_payloads p WHERE p.test_id = t.id) AS actual
     FROM public.tests t WHERE t.exam_id = 'aai-je-atc') z
   WHERE actual IS DISTINCT FROM total_questions) AS size_mismatch,
  (SELECT string_agg(slug || ' ' || shape, '; ' ORDER BY slug) FROM (
     SELECT slug, string_agg((s->>'count'), '/' ORDER BY ord) AS shape
     FROM public.tests t, jsonb_array_elements(t.sections_meta) WITH ORDINALITY AS m(s, ord)
     WHERE t.exam_id = 'aai-je-atc' AND t.content_type = 'pyq_full'
     GROUP BY slug) z
   WHERE shape <> '10/15/14/16/30/30') AS paper_shape_off,
  (SELECT string_agg(slug || ' ' || coalesce(chapters, 'none'), '; ' ORDER BY slug) FROM (
     SELECT t.slug, string_agg(DISTINCT q->>'chapter', ',' ORDER BY q->>'chapter') AS chapters
     FROM public.tests t JOIN public.test_payloads p ON p.test_id = t.id,
     jsonb_array_elements(p.questions_json) q
     WHERE t.exam_id = 'aai-je-atc' AND t.content_type = 'block'
     GROUP BY t.slug) z) AS bank_chapters;
