-- Replace <SLUG> (one place). Read only. Expected for a chapter set: n=20, levels 7/10/3, problems = null.
-- Checks form only: answers, facts and Hindi quality are verified before upload (core.md section 6).
WITH t AS (SELECT * FROM public.tests WHERE exam_id='afcat' AND slug='<SLUG>'),
s AS (SELECT q, ord FROM t JOIN public.test_payloads p ON p.test_id=t.id,
    jsonb_array_elements(p.questions_json) WITH ORDINALITY AS x(q,ord)),
others AS (SELECT lower(q->'question'->>'en')||coalesce(q->>'image_url','') AS stem, q->>'id' AS id
    FROM public.tests o JOIN public.test_payloads p ON p.test_id=o.id, jsonb_array_elements(p.questions_json) q
    WHERE o.exam_id='afcat' AND o.slug<>'<SLUG>'),
agg AS (SELECT count(*) AS n, coalesce(string_agg(chr(65+(q->>'correct_index')::int),'' ORDER BY ord) FILTER (WHERE q->>'correct_index' ~ '^[0-3]$'),'') AS letters,
    count(*) FILTER (WHERE q->>'difficulty'='Easy')||'/'||count(*) FILTER (WHERE q->>'difficulty'='Moderate')||'/'||
    count(*) FILTER (WHERE q->>'difficulty'='Hard') AS levels FROM s),
bad AS (
  SELECT 0::bigint AS ord, 'no AFCAT test with this slug' AS issue WHERE NOT EXISTS (SELECT 1 FROM t)
  UNION ALL SELECT 0,'slug stored more than once' WHERE (SELECT count(*) FROM t)>1
  UNION ALL SELECT 0,'total_questions is not the payload count' FROM t,agg WHERE t.total_questions IS DISTINCT FROM agg.n
  UNION ALL SELECT 0,'marks must be +3/-1' FROM t WHERE positive_marks IS DISTINCT FROM 3 OR negative_marks IS DISTINCT FROM 1
  UNION ALL SELECT 0,'already published' FROM t WHERE is_published IS DISTINCT FROM false
  UNION ALL SELECT 0,'is_free is not set' FROM t WHERE is_free IS NULL
  UNION ALL SELECT 0,'block_number is not the set number' FROM t
    WHERE content_type='block' AND block_number::text IS DISTINCT FROM substring(slug from '-set-(\d+)$')
  UNION ALL SELECT 0,'set number must be 1-4' FROM t WHERE content_type='block' AND (block_number IS NULL OR block_number NOT BETWEEN 1 AND 4)
  UNION ALL SELECT 0,'chapter set needs 20 questions at 7/10/3' FROM t,agg WHERE content_type='block' AND (n<>20 OR levels<>'7/10/3')
  UNION ALL SELECT 0,'letter '||l||' is not used 4-6 times' FROM t,agg,unnest(array['A','B','C','D']) l
    WHERE content_type='block' AND length(letters)-length(replace(letters,l,'')) NOT BETWEEN 4 AND 6
  UNION ALL SELECT 0,'same letter 3 times in a row' FROM agg WHERE letters ~ '(.)\1\1'
  UNION ALL SELECT ord,'options '||l FROM s,unnest(array['en','hi']) l
    WHERE jsonb_typeof(q->'options'->l) IS DISTINCT FROM 'array' OR CASE WHEN jsonb_typeof(q->'options'->l)='array' THEN
      jsonb_array_length(q->'options'->l)<>4 OR (SELECT count(DISTINCT trim(o)) FROM jsonb_array_elements_text(q->'options'->l) o WHERE trim(o)<>'')<>4 END
  UNION ALL SELECT ord,'correct_index' FROM s WHERE coalesce(q->>'correct_index','') !~ '^[0-3]$'
  UNION ALL SELECT ord,'empty question' FROM s WHERE coalesce(trim(q->'question'->>'en'),'')=''
  UNION ALL SELECT ord,'question and options must stay English in hi' FROM s
    WHERE q->'question'->'hi' IS DISTINCT FROM q->'question'->'en' OR q->'options'->'hi' IS DISTINCT FROM q->'options'->'en'
  UNION ALL SELECT ord,k||'.'||l||' empty or long' FROM s,
    (VALUES ('short_trick',180),('detailed',450),('exam_trap',220)) m(k,mx), unnest(array['en','hi']) l
    WHERE coalesce(length(trim(q->'solution'->k->>l)),0) NOT BETWEEN 1 AND mx
  UNION ALL SELECT ord,k||'.hi not Hindi' FROM s, unnest(array['short_trick','detailed','exam_trap']) k
    WHERE coalesce(q->'solution'->k->>'hi','') !~ '[ऀ-ॿ]'
  UNION ALL SELECT ord,'subject differs from the test row' FROM s,t WHERE t.content_type='block' AND q->>'subject' IS DISTINCT FROM t.subject
  UNION ALL SELECT ord,'question id' FROM s,t WHERE t.content_type='block' AND q->>'id' IS DISTINCT FROM
    regexp_replace(t.slug,'-set-(\d+)$','-s\1')||'-q'||lpad(ord::text,2,'0')
  UNION ALL SELECT ord,'question id used elsewhere' FROM s WHERE q->>'id' IN (SELECT id FROM others WHERE id IS NOT NULL)
  UNION ALL SELECT ord,'stem mentions a figure but image_url is empty' FROM s
    WHERE q->'question'->>'en' ~* '\m(figure|diagram)s? (given|shown|below|above)' AND coalesce(q->>'image_url','')=''
  UNION ALL SELECT ord,'repeated stem' FROM s WHERE lower(q->'question'->>'en')||coalesce(q->>'image_url','') IN (SELECT stem FROM others WHERE stem IS NOT NULL)
    OR lower(q->'question'->>'en')||coalesce(q->>'image_url','') IN
      (SELECT lower(q->'question'->>'en')||coalesce(q->>'image_url','') FROM s GROUP BY 1 HAVING count(*)>1)
)
SELECT agg.n, agg.letters, agg.levels, (SELECT string_agg(CASE WHEN ord=0 THEN issue ELSE 'Q'||ord||' '||issue END, '; ' ORDER BY ord) FROM bad) AS problems FROM agg;
