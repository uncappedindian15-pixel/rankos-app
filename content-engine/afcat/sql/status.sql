-- AFCAT status. Read only. Run this first: the database is the truth, not the tracker.
SELECT CASE WHEN content_type='mock_full' THEN 'mock' WHEN content_type='block' THEN 'set' ELSE content_type::text END AS kind, slug, block_number AS set_no, is_published, total_questions, created_at::date AS created,
  (SELECT jsonb_array_length(p.questions_json) FROM public.test_payloads p WHERE p.test_id=tests.id) AS actual_questions
  FROM public.tests WHERE exam_id='afcat'
UNION ALL SELECT 'note', slug, NULL, is_published, NULL, created_at::date, NULL FROM public.notes WHERE exam_id='afcat'
UNION ALL SELECT 'cards', slug, NULL, is_published, jsonb_array_length(cards_json), created_at::date, NULL FROM public.flashcard_decks WHERE exam_id='afcat'
ORDER BY kind, slug;
