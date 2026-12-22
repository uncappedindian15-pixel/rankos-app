-- Replace <slug>. Expected: n=20, letters 5/5/5/5 style string, problems = null.
-- Checks form only; answers and facts are verified before upload (core.md).
WITH s AS (SELECT q, ord FROM public.tests t JOIN public.test_payloads p ON p.test_id=t.id,
    jsonb_array_elements(p.questions_json) WITH ORDINALITY AS x(q,ord) WHERE t.slug='<slug>'),
others AS (SELECT lower(q->'question'->>'en') AS stem FROM public.tests t JOIN public.test_payloads p ON p.test_id=t.id,
    jsonb_array_elements(p.questions_json) q WHERE t.slug<>'<slug>'),
bad AS (
  SELECT ord, 'options' AS issue FROM s, unnest(array['en','hi']) l
    WHERE jsonb_array_length(q->'options'->l)<>4 OR (SELECT count(DISTINCT o) FROM jsonb_array_elements_text(q->'options'->l) o)<>4
  UNION ALL SELECT ord,'correct_index' FROM s WHERE (q->>'correct_index') NOT IN ('0','1','2','3')
  UNION ALL SELECT ord,'empty question' FROM s WHERE coalesce(q->'question'->>'en','')='' OR coalesce(q->'question'->>'hi','')=''
  UNION ALL SELECT ord,k||'.'||l||' empty or long' FROM s,
    (VALUES ('short_trick',180),('detailed',450),('exam_trap',220)) m(k,mx), unnest(array['en','hi']) l
    WHERE coalesce(length(q->'solution'->k->>l),0) NOT BETWEEN 1 AND mx
  UNION ALL SELECT ord,k||'.hi not Hindi' FROM s, unnest(array['short_trick','detailed','exam_trap']) k
    WHERE coalesce(q->'solution'->k->>'hi','') !~ '[ऀ-ॿ]'
  UNION ALL SELECT ord,'English subject: question/options must not be translated' FROM s
    WHERE (SELECT subject FROM public.tests WHERE slug='<slug>')='English'
    AND (q->'question'->>'hi' IS DISTINCT FROM q->'question'->>'en' OR q->'options'->'hi' IS DISTINCT FROM q->'options'->'en')
  UNION ALL SELECT ord,'repeated question' FROM s WHERE lower(q->'question'->>'en') IN (SELECT stem FROM others)
    OR lower(q->'question'->>'en') IN (SELECT lower(q->'question'->>'en') FROM s GROUP BY 1 HAVING count(*)>1)
)
SELECT (SELECT count(*) FROM s) AS n,
  (SELECT string_agg(chr(65+(q->>'correct_index')::int),'' ORDER BY ord) FROM s) AS letters,
  (SELECT string_agg('Q'||ord||' '||issue, '; ' ORDER BY ord) FROM bad) AS problems;
