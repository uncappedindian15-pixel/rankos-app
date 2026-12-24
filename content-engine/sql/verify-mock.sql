-- Replace <n>. Works after every section. Expected: problems = null; letters 6-7 each per section; difficulty 9/12/4 per section.
-- `similar` lists questions close to an older ICG question: read each pair, rewrite real repeats. Form only; facts are checked before upload.
WITH allq AS (SELECT t.slug, q, ord FROM public.tests t JOIN public.test_payloads p ON p.test_id=t.id,
    jsonb_array_elements(p.questions_json) WITH ORDINALITY AS x(q,ord) WHERE t.exam_id='icg-cgcat'),
s AS (SELECT q, ord::int AS ord, ((ord-1)/25+1)::int AS sec, (q->>'correct_index')::int AS ci FROM allq WHERE slug='icg-cgcat-full-mock-<n>'),
names(sec,name) AS (VALUES (1,'English'),(2,'Reasoning & Numerical Ability'),(3,'General Science & Mathematical Aptitude'),(4,'General Knowledge')),
bad AS (
  SELECT ord,'options' AS issue FROM s, unnest(array['en','hi']) l
    WHERE jsonb_array_length(q->'options'->l)<>4 OR (SELECT count(DISTINCT o) FROM jsonb_array_elements_text(q->'options'->l) o)<>4
  UNION ALL SELECT ord,'correct_index' FROM s WHERE ci NOT BETWEEN 0 AND 3
  UNION ALL SELECT ord,'id' FROM s WHERE q->>'id' <> 'icg-mock<n>-q'||lpad(ord::text,3,'0')
  UNION ALL SELECT ord,'subject' FROM s JOIN names USING (sec) WHERE q->>'subject' IS DISTINCT FROM name
  UNION ALL SELECT ord,'chapter' FROM s WHERE coalesce(q->>'chapter','')=''
  UNION ALL SELECT ord,'empty question' FROM s WHERE coalesce(q->'question'->>'en','')='' OR coalesce(q->'question'->>'hi','')=''
  UNION ALL SELECT ord,k||'.'||l||' empty or long' FROM s,(VALUES ('short_trick',180),('detailed',450),('exam_trap',220)) m(k,mx), unnest(array['en','hi']) l
    WHERE coalesce(length(q->'solution'->k->>l),0) NOT BETWEEN 1 AND mx
  UNION ALL SELECT ord,k||'.hi not Hindi' FROM s, unnest(array['short_trick','detailed','exam_trap']) k WHERE coalesce(q->'solution'->k->>'hi','') !~ '[ऀ-ॿ]'
  UNION ALL SELECT ord,'English must not be translated' FROM s WHERE sec=1 AND (q->'question'->'hi'<>q->'question'->'en' OR q->'options'->'hi'<>q->'options'->'en')
  UNION ALL SELECT ord,'question not in Hindi' FROM s WHERE sec>1 AND q->'question'->>'hi' !~ '[ऀ-ॿ]'
  UNION ALL SELECT ord,'trick does not end with the answer' FROM s WHERE q->'solution'->'short_trick'->>'en' !~ (chr(65+ci)||'\.$') OR q->'solution'->'short_trick'->>'hi' !~ (chr(65+ci)||'।$')
  UNION ALL SELECT ord,'numbers differ in Hindi question' FROM s WHERE sec>1 AND
    (SELECT string_agg(m[1],',' ORDER BY m[1]) FROM regexp_matches(q->'question'->>'en','\d+(?:\.\d+)?','g') m) IS DISTINCT FROM
    (SELECT string_agg(m[1],',' ORDER BY m[1]) FROM regexp_matches(q->'question'->>'hi','\d+(?:\.\d+)?','g') m)
  UNION ALL SELECT ord,'banned or $' FROM s WHERE q::text ~* 'all of the above|\$'
),
w AS (SELECT slug, ord, q, array(SELECT DISTINCT x FROM regexp_split_to_table(lower((CASE WHEN q->'question'->>'en' LIKE 'Read the passage%' THEN right(q->'question'->>'en',400) ELSE q->'question'->>'en' END)
    ||' '||(q->'options'->'en'->>((q->>'correct_index')::int))),'[^a-z0-9]+') x WHERE (length(x)>2 OR x ~ '[0-9]') AND x NOT IN ('the','and','which','what','who','for','was','are','with','from','that','this','following','choose')) AS a FROM allq),
sim AS (SELECT n.ord, o.slug, o.ord AS oord, (SELECT count(*) FROM unnest(n.a) z WHERE z=ANY(o.a))::numeric/greatest(1,(SELECT count(DISTINCT z) FROM unnest(n.a||o.a) z)) AS j
  FROM w n JOIN w o ON o.slug<>n.slug WHERE n.slug='icg-cgcat-full-mock-<n>')
SELECT (SELECT count(*) FROM s) AS n,
  (SELECT string_agg(l,' ' ORDER BY sec) FROM (SELECT sec,string_agg(chr(65+ci),'' ORDER BY ord) l FROM s GROUP BY sec) z) AS letters,
  (SELECT string_agg(l,' | ' ORDER BY sec) FROM (SELECT sec, count(*) FILTER (WHERE q->>'difficulty'='Easy')||'/'||count(*) FILTER (WHERE q->>'difficulty'='Moderate')||'/'||count(*) FILTER (WHERE q->>'difficulty'='Hard') l FROM s GROUP BY sec) z) AS difficulty,
  (SELECT string_agg(ord::text,',' ORDER BY ord) FROM s WHERE length(q->'options'->'en'->>ci) > 1.25*(SELECT max(length(o)) FROM jsonb_array_elements_text(q->'options'->'en') WITH ORDINALITY z(o,k) WHERE k<>ci+1)) AS right_option_much_longer,
  (SELECT string_agg('Q'||ord||' '||issue,'; ' ORDER BY ord) FROM bad) AS problems,
  (SELECT string_agg('Q'||ord||'~'||replace(slug,'icg-cgcat-','')||' Q'||oord||' '||round(j,2),'; ' ORDER BY j DESC) FROM sim WHERE j>=0.5) AS similar;
