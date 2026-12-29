-- Publish ONE reviewed AAI JE (ATC) product, after the owner confirms the exact list.
-- Never run this on a whole exam at once. Replace <SLUG>.
-- A row is published only if its payload is complete and its size matches its content type.
UPDATE public.tests
SET is_published = true, version = version + 1, updated_at = now()
WHERE exam_id = 'aai-je-atc'
  AND slug = '<SLUG>'
  AND is_published = false
  AND total_questions > 0
  AND EXISTS (
    SELECT 1 FROM public.test_payloads p
    WHERE p.test_id = tests.id
      AND jsonb_array_length(p.questions_json) = tests.total_questions
      AND tests.total_questions = CASE tests.content_type
            WHEN 'pyq_full' THEN 120
            WHEN 'block' THEN 20
            ELSE tests.total_questions
          END)
RETURNING slug, total_questions, is_published, version;
