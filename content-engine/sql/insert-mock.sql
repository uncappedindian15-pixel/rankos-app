-- TEMPLATE ONLY. Fill a copy outside the repo; this repo is public, never commit questions or answers.
-- STEP 1, once per mock: hidden, empty test.
WITH ins AS (INSERT INTO public.tests (slug,title,exam_id,category,duration_mins,total_questions,positive_marks,negative_marks,
  content_type,is_free,is_published,sections_meta)
  VALUES ('icg-cgcat-full-mock-<n>','ICG CGCAT Full Mock <n>','icg-cgcat','Mock',120,0,4,1,'mock_full',false,false,
  '[{"name":"English","count":25},{"name":"Reasoning & Numerical Ability","count":25},{"name":"General Science & Mathematical Aptitude","count":25},{"name":"General Knowledge","count":25}]')
  RETURNING id)
-- New mocks start paid. Apply only a reviewed, explicit free designation separately.
INSERT INTO public.test_payloads (test_id,questions_json) SELECT id,'[]'::jsonb FROM ins;

-- STEP 2, once per section (sec = 1..4). Row format as in insert.sql. Does nothing if the earlier sections are not there or this one already is.
-- chapters = the "chapters" line of the slot list. The JSON must not contain the text $j$.
WITH cfg AS (SELECT <n> AS mock, <sec> AS sec, '<exact subject>' AS subject, string_to_array('<chapters>',',') AS ch),
src AS (SELECT $j$[
 ["Easy",0,"q en",null,["a","b","c","d"],null,"trick en","trick hi","detail en","detail hi","trap en","trap hi"]
]$j$::jsonb AS d),
q AS (SELECT count(*) AS n, jsonb_agg(jsonb_build_object('id','icg-mock'||cfg.mock||'-q'||lpad((25*(cfg.sec-1)+i)::text,3,'0'),
  'pyq_tag','Practice','subject',cfg.subject,'chapter',cfg.ch[i],'difficulty',e->>0,'correct_index',(e->>1)::int,
  'question',jsonb_build_object('en',e->>2,'hi',coalesce(e->>3,e->>2)),
  'options',jsonb_build_object('en',e->4,'hi',CASE WHEN jsonb_typeof(e->5)='array' THEN e->5 ELSE e->4 END),
  'solution',jsonb_build_object('short_trick',jsonb_build_object('en',e->>6,'hi',e->>7),
    'detailed',jsonb_build_object('en',e->>8,'hi',e->>9),'exam_trap',jsonb_build_object('en',e->>10,'hi',e->>11))) ORDER BY i) AS qs
  FROM cfg, src, jsonb_array_elements(src.d) WITH ORDINALITY AS t(e,i)),
up AS (UPDATE public.test_payloads p SET questions_json = p.questions_json || q.qs FROM q, cfg, public.tests t
  WHERE t.id=p.test_id AND t.slug='icg-cgcat-full-mock-'||cfg.mock AND NOT t.is_published AND q.n=25
  AND jsonb_array_length(p.questions_json)=25*(cfg.sec-1) RETURNING p.test_id, jsonb_array_length(p.questions_json) AS total)
UPDATE public.tests t SET total_questions=up.total FROM up WHERE t.id=up.test_id RETURNING t.slug, t.total_questions;
