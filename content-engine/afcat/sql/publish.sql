-- Only for `afcat publish`, only after the owner has confirmed the exact list from step 1.
-- Step 1: show this list with counts to the owner and wait.
SELECT slug, title, total_questions, jsonb_array_length(p.questions_json) AS actual_questions
FROM public.tests t LEFT JOIN public.test_payloads p ON p.test_id=t.id WHERE exam_id='afcat' AND is_published=false ORDER BY slug;

-- Step 2: fill in the confirmed slugs, one by one. The number of returned rows must equal the confirmed count.
UPDATE public.tests SET is_published=true
WHERE exam_id='afcat' AND is_published=false AND slug = ANY(ARRAY['<CONFIRMED-SLUG-1>','<CONFIRMED-SLUG-2>'])
  AND total_questions > 0
  AND (content_type <> 'block' OR total_questions = 20)
  AND (content_type <> 'mock_full' OR total_questions = 100)
  AND EXISTS (SELECT 1 FROM public.test_payloads p WHERE p.test_id=tests.id
              AND jsonb_array_length(p.questions_json)=tests.total_questions)
RETURNING slug, total_questions;
