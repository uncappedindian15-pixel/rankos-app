-- Only for `afcat publish`, only after the owner has confirmed the exact list from step 1.
-- Step 1: show this list with counts to the owner and wait.
SELECT slug, title, total_questions FROM public.tests WHERE exam_id='afcat' AND is_published=false ORDER BY slug;

-- Step 2: fill in the confirmed slugs, one by one. The number of returned rows must equal the confirmed count.
UPDATE public.tests SET is_published=true
WHERE exam_id='afcat' AND is_published=false AND slug = ANY(ARRAY['<CONFIRMED-SLUG-1>','<CONFIRMED-SLUG-2>'])
RETURNING slug, total_questions;
