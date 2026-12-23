-- AFCAT status. Read only. Run this first: the database is the truth, not the tracker.
SELECT 'set' AS kind, slug, block_number AS set_no, is_published, total_questions, created_at::date AS created
  FROM public.tests WHERE exam_id='afcat'
UNION ALL SELECT 'note', slug, NULL, is_published, NULL, created_at::date FROM public.notes WHERE exam_id='afcat'
UNION ALL SELECT 'cards', slug, NULL, is_published, jsonb_array_length(cards_json), created_at::date FROM public.flashcard_decks WHERE exam_id='afcat'
ORDER BY kind, slug;
