-- DRAFT — owner review required; do not apply as part of deployment.
--
-- This is deliberately not a "first row in each group" designation migration.
-- Content type, source labels and payload provenance determine the correction.
-- Migration 060 (freemium RLS) was applied separately; this file does not alter
-- RLS, payment settings, attempts, or any content payload.
--
-- Owner decisions encoded here:
--   * ICG Official Model Paper is an official model paper, not a genuine PYQ.
--     Reclassify that exact row as paid regular mock content.
--   * ICG Full Mock 1 and the approved ICG chapter drill remain explicitly free.
--   * No AFCAT or ICG PYQ row is created; their free PYQ slots remain empty.
--   * AFCAT's second free-mock requirement is unfinished. No AFCAT row is
--     inserted, relabelled, or silently made free by this draft.

DO $$
DECLARE
  v_model RECORD;
  v_mock RECORD;
  v_drill RECORD;
  v_payload JSONB;
  v_questions JSONB;
  v_question_count INTEGER;
  v_bad_provenance INTEGER;
BEGIN
  -- Lock only the three exact rows that this draft is allowed to touch.
  SELECT * INTO v_model
  FROM public.tests
  WHERE id = 'a2910a47-93f0-46d7-87fa-275eb0e6a125'
    AND slug = 'icg-cgcat-official-model-paper'
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '061: ICG Official Model Paper row is missing or its identity changed';
  END IF;
  IF v_model.exam_id IS DISTINCT FROM 'icg-cgcat'
    OR v_model.title IS DISTINCT FROM 'ICG CGCAT Official Model Paper'
    OR v_model.is_published IS NOT TRUE THEN
    RAISE EXCEPTION '061: ICG model paper metadata no longer matches the approved row';
  END IF;
  -- Accept the already-corrected state for a safe retry, but never infer that
  -- any other PYQ or model-paper row has the same provenance.
  IF NOT (
    (v_model.category IS NOT DISTINCT FROM 'PYQ' AND v_model.content_type IS NOT DISTINCT FROM 'pyq_full')
    OR (v_model.category IS NOT DISTINCT FROM 'Mock' AND v_model.content_type IS NOT DISTINCT FROM 'mock_full' AND v_model.is_free IS FALSE)
  ) THEN
    RAISE EXCEPTION '061: ICG model paper has unexpected category/content type';
  END IF;

  SELECT questions_json INTO v_payload
  FROM public.test_payloads
  WHERE test_id = v_model.id;
  IF NOT FOUND THEN
    RAISE EXCEPTION '061: ICG model paper payload is missing';
  END IF;
  v_questions := CASE
    WHEN jsonb_typeof(v_payload) = 'array' THEN v_payload
    WHEN jsonb_typeof(v_payload -> 'questions') = 'array' THEN v_payload -> 'questions'
    ELSE '[]'::jsonb
  END;
  IF jsonb_typeof(v_questions) <> 'array' THEN
    RAISE EXCEPTION '061: ICG model paper payload is not a question array';
  END IF;
  SELECT count(*),
         count(*) FILTER (
           WHERE COALESCE(q ->> 'pyq_tag', '') NOT IN (
             'Official Model Paper', 'Official Model Paper (Technical)'
           )
         )
  INTO v_question_count, v_bad_provenance
  FROM jsonb_array_elements(v_questions) AS q;
  IF v_question_count <> 100 OR v_bad_provenance <> 0 THEN
    RAISE EXCEPTION '061: ICG model paper provenance does not match the approved 100-question official model paper';
  END IF;

  SELECT * INTO v_mock
  FROM public.tests
  WHERE id = 'f12416d9-ad76-4ab2-875a-5d5b38393c12'
    AND slug = 'icg-cgcat-full-mock-1'
  FOR UPDATE;
  IF NOT FOUND
    OR v_mock.exam_id IS DISTINCT FROM 'icg-cgcat'
    OR v_mock.category IS DISTINCT FROM 'Mock'
    OR v_mock.content_type IS DISTINCT FROM 'mock_full'
    OR v_mock.is_published IS NOT TRUE THEN
    RAISE EXCEPTION '061: ICG Full Mock 1 identity or metadata changed';
  END IF;
  SELECT questions_json INTO v_payload
  FROM public.test_payloads
  WHERE test_id = v_mock.id;
  IF NOT FOUND THEN
    RAISE EXCEPTION '061: ICG Full Mock 1 payload is missing';
  END IF;
  v_questions := CASE
    WHEN jsonb_typeof(v_payload) = 'array' THEN v_payload
    WHEN jsonb_typeof(v_payload -> 'questions') = 'array' THEN v_payload -> 'questions'
    ELSE '[]'::jsonb
  END;
  SELECT count(*),
         count(*) FILTER (WHERE COALESCE(q ->> 'pyq_tag', '') <> 'Practice')
  INTO v_question_count, v_bad_provenance
  FROM jsonb_array_elements(v_questions) AS q;
  IF v_question_count <> 100 OR v_bad_provenance <> 0 THEN
    RAISE EXCEPTION '061: ICG Full Mock 1 is not the approved 100-question Practice mock';
  END IF;

  SELECT * INTO v_drill
  FROM public.tests
  WHERE id = '329ef141-9f8d-42e9-a3a6-aab4b77138e4'
    AND slug = 'icg-cgcat-percentage-profit-loss-and-expenditure-set-1'
  FOR UPDATE;
  IF NOT FOUND
    OR v_drill.exam_id IS DISTINCT FROM 'icg-cgcat'
    OR v_drill.category IS DISTINCT FROM 'Mock'
    OR v_drill.content_type IS DISTINCT FROM 'block'
    OR v_drill.block_number IS DISTINCT FROM 1
    OR v_drill.is_published IS NOT TRUE THEN
    RAISE EXCEPTION '061: approved ICG drill identity or metadata changed';
  END IF;
  SELECT questions_json INTO v_payload
  FROM public.test_payloads
  WHERE test_id = v_drill.id;
  IF NOT FOUND THEN
    RAISE EXCEPTION '061: approved ICG drill payload is missing';
  END IF;
  v_questions := CASE
    WHEN jsonb_typeof(v_payload) = 'array' THEN v_payload
    WHEN jsonb_typeof(v_payload -> 'questions') = 'array' THEN v_payload -> 'questions'
    ELSE '[]'::jsonb
  END;
  SELECT count(*),
         count(*) FILTER (WHERE COALESCE(q ->> 'pyq_tag', '') <> 'Practice')
  INTO v_question_count, v_bad_provenance
  FROM jsonb_array_elements(v_questions) AS q;
  IF v_question_count <> 20 OR v_bad_provenance <> 0 THEN
    RAISE EXCEPTION '061: approved ICG drill is not the expected 20-question Practice block';
  END IF;

  -- The only reclassification: exact row, exact source provenance, paid regular
  -- mock. No question text, answer key, or PYQ label is invented.
  UPDATE public.tests
  SET category = 'Mock',
      content_type = 'mock_full',
      is_free = false
  WHERE id = v_model.id
    AND slug = 'icg-cgcat-official-model-paper';

  -- Preserve the two explicitly approved free ICG rows. These updates are
  -- guarded by the identity/provenance checks above, never by array position.
  UPDATE public.tests
  SET is_free = true
  WHERE id = v_mock.id
    AND slug = 'icg-cgcat-full-mock-1';
  UPDATE public.tests
  SET is_free = true
  WHERE id = v_drill.id
    AND slug = 'icg-cgcat-percentage-profit-loss-and-expenditure-set-1';
END;
$$;

-- Read-only audit for the owner. AFCAT is intentionally absent from the UPDATE
-- statements above: its second free mock is not an approved existing free
-- designation, and missing content must not be fabricated.
SELECT exam_id, slug, category, content_type, is_free, is_published
FROM public.tests
WHERE id IN (
  'c0b1560d-bb74-40d2-817b-cf427c8f971f',
  '3c8494f6-b8ab-45a8-bbe1-ce131b1298d5',
  'f12416d9-ad76-4ab2-875a-5d5b38393c12',
  'a2910a47-93f0-46d7-87fa-275eb0e6a125',
  '329ef141-9f8d-42e9-a3a6-aab4b77138e4'
)
ORDER BY exam_id, slug;
