-- TEMPLATE ONLY. Fill a copy outside the repo (/tmp/afcat/<slug>.sql); this repo is public.
-- Placeholders: <CHAPTER-SLUG> <SET> <CHAPTER> <SUBJECT> <IS_FREE> <QUESTIONS_JSON>
-- One statement, so the test row and its payload are saved together or not at all.
-- Returns 0 rows if the AFCAT slug already exists: then read the stored set, do not overwrite it.
-- `tests.slug` is unique in the database, so this can never replace a row of another exam.
WITH src AS (SELECT $afcat$<QUESTIONS_JSON>$afcat$::jsonb AS qs),
ins AS (
  INSERT INTO public.tests (slug,title,exam_id,category,subject,chapter,duration_mins,total_questions,
      positive_marks,negative_marks,content_type,block_number,is_free,is_published)
  SELECT 'afcat-<CHAPTER-SLUG>-set-<SET>','<CHAPTER> — Set <SET>','afcat','Mock','<SUBJECT>','<CHAPTER>',24,
      jsonb_array_length(qs),3,1,'block',<SET>,<IS_FREE>,false
  FROM src
  WHERE NOT EXISTS (SELECT 1 FROM public.tests WHERE exam_id='afcat' AND slug='afcat-<CHAPTER-SLUG>-set-<SET>')
  RETURNING id, slug, total_questions, is_published),
pay AS (INSERT INTO public.test_payloads (test_id,questions_json) SELECT ins.id, src.qs FROM ins, src RETURNING test_id)
SELECT ins.* FROM ins JOIN pay ON pay.test_id=ins.id;
