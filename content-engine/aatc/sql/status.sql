-- AAI JE (ATC) status. Read only. Run this first: the database is the truth, not the tracker.
-- Every row this pipeline owns starts with 'aai-je-atc-'.
SELECT
  CASE
    WHEN content_type = 'pyq_full' THEN 'paper'
    WHEN content_type = 'pyq_subject' THEN 'section'
    WHEN content_type = 'block' THEN 'bank'
    ELSE content_type::text
  END AS kind,
  slug, total_questions, is_published, is_free, created_at::date AS created,
  (SELECT jsonb_array_length(p.questions_json) FROM public.test_payloads p WHERE p.test_id = tests.id) AS actual_questions,
  updated_at::date AS updated
FROM public.tests
WHERE exam_id = 'aai-je-atc'
ORDER BY kind, slug;
