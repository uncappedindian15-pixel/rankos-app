-- TEMPLATE ONLY. Fill a copy outside the repo (e.g. /tmp/icg/<slug>.sql); this repo is public, never commit questions or answers here.
-- Upload one set as a draft. Replace <...> and the rows. Run with the Supabase connector (execute_query).
-- Row: [difficulty, correct_index, q_en, q_hi, [4 options en], [4 options hi] or null if same,
--       trick_en, trick_hi, detailed_en, detailed_hi, trap_en, trap_hi]
-- English-subject sets: q_hi = null and Hindi options = null, so both copy the English.
-- In SQL text use JSON escapes (\n for a new line). The JSON must not contain the text $j$.
WITH src AS (SELECT $j$[
 ["Easy",0,"q en",null,["a","b","c","d"],null,"trick en","trick hi","detail en","detail hi","trap en","trap hi"]
]$j$::jsonb AS d),
q AS (SELECT jsonb_agg(jsonb_build_object('id','<chapter-slug>-s<set>-q'||lpad(n::text,2,'0'),'pyq_tag','Practice','subject','<subject>',
  'difficulty',e->>0,'correct_index',(e->>1)::int,
  'question',jsonb_build_object('en',e->>2,'hi',coalesce(e->>3,e->>2)),
  'options',jsonb_build_object('en',e->4,'hi',CASE WHEN jsonb_typeof(e->5)='array' THEN e->5 ELSE e->4 END),
  'solution',jsonb_build_object('short_trick',jsonb_build_object('en',e->>6,'hi',e->>7),
    'detailed',jsonb_build_object('en',e->>8,'hi',e->>9),'exam_trap',jsonb_build_object('en',e->>10,'hi',e->>11))) ORDER BY n) AS qs
  FROM src, jsonb_array_elements(src.d) WITH ORDINALITY AS t(e,n)),
ins AS (INSERT INTO public.tests (slug,title,exam_id,category,subject,chapter,duration_mins,total_questions,
  positive_marks,negative_marks,content_type,block_number,is_free,is_published)
  SELECT '<slug>','<title>','icg-cgcat','Mock','<subject>','<chapter>',24,jsonb_array_length(qs),4,1,'block',<set>,false,false FROM q
  RETURNING id)
INSERT INTO public.test_payloads (test_id,questions_json) SELECT ins.id,q.qs FROM ins,q;
