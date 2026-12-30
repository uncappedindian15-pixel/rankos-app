-- Replace <SLUG>. Run after every section; expected: problems = null, digest = the digest printed by check-pyq.mjs.
-- `similar` lists questions close to another AAI ATC question (another paper/bank): read each pair and rewrite real repeats.
-- Form is checked here; facts and numbers are verified before upload, and computed again in code.
WITH t AS (
  SELECT id, slug, content_type, sections_meta, total_questions
  FROM public.tests WHERE slug = '<SLUG>' AND exam_id = 'aai-je-atc'),
meta AS (
  SELECT t.slug, m.ord AS sec, m.s->>'name' AS name, (m.s->>'count')::int AS cnt,
    coalesce(sum((m.s->>'count')::int) OVER (PARTITION BY t.slug ORDER BY m.ord
      ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0) AS before
  FROM t, jsonb_array_elements(t.sections_meta) WITH ORDINALITY AS m(s, ord)),
allq AS (
  SELECT t.slug, q, ord FROM public.tests t JOIN public.test_payloads p ON p.test_id = t.id,
    jsonb_array_elements(p.questions_json) WITH ORDINALITY AS x(q, ord)
  WHERE t.exam_id = 'aai-je-atc'),
s AS (
  SELECT m.slug, m.sec, m.name AS section, a.ord::int AS ord, a.q,
    (a.q->>'correct_index')::int AS ci
  FROM allq a JOIN meta m ON m.slug = a.slug AND a.ord > m.before AND a.ord <= m.before + m.cnt),
bad AS (
  SELECT ord, 'count' AS issue FROM s GROUP BY ord HAVING count(*) > 1
  UNION ALL SELECT ord, 'options' FROM s, unnest(array['en','hi']) l
    WHERE jsonb_array_length(q->'options'->l) <> 4
       OR (SELECT count(DISTINCT o) FROM jsonb_array_elements_text(q->'options'->l) o) <> 4
  UNION ALL SELECT ord, 'correct_index' FROM s WHERE ci NOT BETWEEN 0 AND 3
  UNION ALL SELECT ord, 'id' FROM s WHERE q->>'id' <> (SELECT slug FROM t) || '-q' || lpad(ord::text, 3, '0')
  UNION ALL SELECT ord, 'subject' FROM s WHERE q->>'subject' IS DISTINCT FROM
    -- Some rows spell the last section 'Mathematics' (the exam's own wording), others 'Maths'; both map to the app id.
    (SELECT app FROM (VALUES ('English','English'),('Reasoning','Reasoning'),('Quant','Quant'),
      ('GK','GK'),('Physics','Physics'),('Maths','Maths'),('Mathematics','Maths')) v(name, app)
      WHERE v.name = s.section)
  UNION ALL SELECT ord, 'chapter' FROM s WHERE coalesce(q->>'chapter', '') = ''
  UNION ALL SELECT ord, 'pyq_tag' FROM s WHERE coalesce(q->>'pyq_tag', '') = ''
  UNION ALL SELECT ord, 'empty question' FROM s
    WHERE coalesce(q->'question'->>'en', '') = '' OR coalesce(q->'question'->>'hi', '') = ''
  UNION ALL SELECT ord, 'english must stay english' FROM s WHERE section = 'English'
    AND (q->'question'->'hi' IS DISTINCT FROM q->'question'->'en' OR q->'options'->'hi' IS DISTINCT FROM q->'options'->'en')
  UNION ALL SELECT ord, 'question not in Hindi' FROM s WHERE section <> 'English' AND (q->'question'->>'hi') !~ '[ऀ-ॿ]'
  UNION ALL SELECT ord, 'an option is not in Hindi' FROM s WHERE section <> 'English'
    AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(q->'options'->'hi') WITH ORDINALITY AS k(o, i)
      WHERE o !~ '[ऀ-ॿ]' AND o IS DISTINCT FROM (q->'options'->'en'->>((i - 1)::int)))
  UNION ALL SELECT ord, k || '.' || l || ' empty or long' FROM s,
    (VALUES ('short_trick',180), ('detailed',450), ('exam_trap',220)) cap(k, mx), unnest(array['en','hi']) l
    WHERE coalesce(length(q->'solution'->k->>l), 0) NOT BETWEEN 1 AND mx
  UNION ALL SELECT ord, k || '.hi not Hindi' FROM s, unnest(array['short_trick','detailed','exam_trap']) k
    WHERE coalesce(q->'solution'->k->>'hi', '') !~ '[ऀ-ॿ]'
  UNION ALL SELECT ord, 'trick does not end with the answer letter' FROM s
    WHERE (q->'solution'->'short_trick'->>'en') !~ (chr(65 + ci) || '\.$')
       OR (q->'solution'->'short_trick'->>'hi') !~ (chr(65 + ci) || '[।.]?$')
  UNION ALL SELECT ord, 'numbers differ in Hindi question' FROM s WHERE section <> 'English' AND
    (SELECT string_agg(x[1], ',' ORDER BY x[1]) FROM regexp_matches(q->'question'->>'en', '\d+(?:\.\d+)?', 'g') x) IS DISTINCT FROM
    (SELECT string_agg(x[1], ',' ORDER BY x[1]) FROM regexp_matches(q->'question'->>'hi', '\d+(?:\.\d+)?', 'g') x)
  UNION ALL SELECT ord, 'banned wording' FROM s
    WHERE q::text ~* 'all of the above|none of the above|will definitely come|guaranteed|sure-shot'
  UNION ALL SELECT ord, '$ outside physics/maths' FROM s WHERE section NOT IN ('Physics','Maths') AND q::text LIKE '%$%'
    -- A printed symbol series legitimately contains $ between its (LEFT) and (RIGHT) markers.
    AND NOT (section = 'Reasoning' AND (q->'question'->>'en') ~* '\(LEFT\)[\s\S]*\(RIGHT\)')
  UNION ALL SELECT ord, 'PYQ tag without a source' FROM s
    WHERE (q->>'pyq_tag') LIKE 'PYQ %' AND coalesce(q->>'source', '') = ''
  UNION ALL SELECT ord, 'source on a pattern tag' FROM s
    WHERE (q->>'pyq_tag') NOT LIKE 'PYQ %' AND coalesce(q->>'source', '') <> ''
  UNION ALL SELECT ord, 'image_url is not a self-drawn svg' FROM s
    WHERE coalesce(q->>'image_url', '') <> ''
      AND (q->>'image_url' !~* '^data:image/svg\+xml[;,]' OR q->>'image_url' !~ '<svg[^>]*viewBox='
           OR q->>'image_url' ~* '<script|onload=|onerror=|<foreignObject|xlink:href="http')
  UNION ALL SELECT ord, 'image on a PYQ item' FROM s
    WHERE (q->>'pyq_tag') LIKE 'PYQ %' AND coalesce(q->>'image_url', '') <> ''
  UNION ALL SELECT ord, 'figure stem without a picture' FROM s
    WHERE (q->'question'->>'en') ~* '(mirror image|paper folding|given figure|figure series|shown below|diagram given|given diagram)'
      AND coalesce(q->>'image_url', '') = ''
),
w AS (
  SELECT slug, ord, q,
    array(SELECT DISTINCT x FROM regexp_split_to_table(lower(
      CASE WHEN q->'question'->>'en' LIKE 'Read the passage%' THEN right(q->'question'->>'en', 400)
           ELSE q->'question'->>'en' END
      || ' ' || (q->'options'->'en'->ci)), '[^a-z0-9]+') x
      WHERE (length(x) > 2 OR x ~ '[0-9]')
        AND x NOT IN ('the','and','which','what','who','for','was','are','with','from','that','this','following','choose')) AS a
  FROM s WHERE ci BETWEEN 0 AND 3),
sim AS (
  SELECT n.ord, o.slug, o.ord AS oord,
    (SELECT count(*) FROM unnest(n.a) z WHERE z = ANY(o.a))::numeric
      / greatest(1, (SELECT count(DISTINCT z) FROM unnest(n.a || o.a) z)) AS jac
  FROM w n JOIN w o ON o.slug <> n.slug WHERE n.slug = '<SLUG>')
SELECT
  (SELECT count(*) FROM s) AS n,
  (SELECT total_questions FROM t) AS declared,
  (SELECT string_agg(section || ' ' || got || '/' || want, ' | ' ORDER BY sec) FROM (
     SELECT s.sec, s.section, count(*) AS got, min(m2.cnt) AS want
     FROM s JOIN meta m2 ON m2.sec = s.sec GROUP BY s.sec, s.section) z) AS sections,
  (SELECT string_agg(l, ' ' ORDER BY sec) FROM (
     SELECT sec, string_agg(chr(65 + ci), '' ORDER BY ord) AS l FROM s GROUP BY sec) z) AS letters,
  (SELECT string_agg(l, ' | ' ORDER BY sec) FROM (
     SELECT sec, count(*) FILTER (WHERE q->>'difficulty' = 'Easy')
       || '/' || count(*) FILTER (WHERE q->>'difficulty' = 'Moderate')
       || '/' || count(*) FILTER (WHERE q->>'difficulty' = 'Hard') AS l FROM s GROUP BY sec) z) AS difficulty,
  (SELECT string_agg(ord::text, ',' ORDER BY ord) FROM s WHERE length(q->'options'->'en'->>ci)
     > 1.25 * (SELECT max(length(o)) FROM jsonb_array_elements_text(q->'options'->'en') WITH ORDINALITY z(o,k) WHERE k <> ci + 1)) AS right_option_much_longer,
  (SELECT md5(string_agg(fp, E'\n' ORDER BY ord)) FROM (
     SELECT ord, md5(concat_ws(chr(1),
       q->>'id', q->>'pyq_tag', coalesce(q->>'source', ''), q->>'subject', q->>'chapter', q->>'difficulty',
       q->>'correct_index', q->'question'->>'en', q->'question'->>'hi',
       (SELECT string_agg(o, chr(2) ORDER BY k) FROM jsonb_array_elements_text(q->'options'->'en') WITH ORDINALITY a(o,k)),
       (SELECT string_agg(o, chr(2) ORDER BY k) FROM jsonb_array_elements_text(q->'options'->'hi') WITH ORDINALITY a(o,k)),
       q->'solution'->'short_trick'->>'en', q->'solution'->'short_trick'->>'hi',
       q->'solution'->'detailed'->>'en', q->'solution'->'detailed'->>'hi',
       q->'solution'->'exam_trap'->>'en', q->'solution'->'exam_trap'->>'hi', coalesce(q->>'image_url', ''))) AS fp
     FROM s) z) AS digest,
  (SELECT string_agg('Q' || ord || ' ' || issue, '; ' ORDER BY ord) FROM bad) AS problems,
  (SELECT string_agg('Q' || ord || '~' || replace(slug, 'aai-je-atc-', '') || ' Q' || oord || ' ' || round(jac, 2), '; ' ORDER BY jac DESC)
     FROM sim WHERE jac >= 0.5) AS similar;
