-- Fill the first list: one line per note, with its chapter slug and the "codes" line of its task. Expected: problems = null in every row.
-- Checks form only; facts, sums and the open-book test are done before upload (types/short-notes.md).
WITH want(slug,codes) AS (VALUES
  ('<slug>', array[<codes>]),
  ('<slug>', array[<codes>])),
n AS (SELECT w.slug AS s, w.codes, b.subject, b.title, b.chapter, b.is_published, b.content_json AS c FROM want w JOIN public.notes b ON b.slug='icg-cgcat-'||w.slug||'-notes'),
s AS (SELECT s, x, i::int FROM n, jsonb_array_elements(c->'sections') WITH ORDINALITY t(x,i)),
raw AS (
  SELECT s, 'exam_lens' AS f, 260 AS mx, c->'exam_lens' AS v FROM n
  UNION ALL SELECT s,'summary',420,c->'summary' FROM n
  UNION ALL SELECT s,'S'||i||' '||k, m, x->k FROM s, (VALUES ('heading',45),('core_concept',420),('short_trick',220),('exam_trap',220)) z(k,m)
  UNION ALL SELECT s,'S'||i||' example '||k, m, x->'example'->k FROM s, (VALUES ('q',200),('a',260)) z(k,m) WHERE x ? 'example'
  UNION ALL SELECT s,'S'||i||' formula '||o, 120, y FROM s, jsonb_array_elements(x->'formulas') WITH ORDINALITY z(y,o)
  UNION ALL SELECT s,'S'||i||' table head', 60, y FROM s, jsonb_array_elements(x->'table'->'head') y
  UNION ALL SELECT s,'S'||i||' table row '||o, 60, y FROM s, jsonb_array_elements(x->'table'->'rows') WITH ORDINALITY z(r,o), jsonb_array_elements(r) y
  UNION ALL SELECT s,'check '||o||' '||k, 160, y->k FROM n, jsonb_array_elements(c->'quick_check') WITH ORDINALITY z(y,o), unnest(array['q','a']) k),
t AS (SELECT s, f, mx, CASE jsonb_typeof(v) WHEN 'string' THEN v#>>'{}' ELSE v->>'en' END AS en, CASE jsonb_typeof(v) WHEN 'string' THEN v#>>'{}' ELSE v->>'hi' END AS hi FROM raw),
bad AS (
  SELECT slug AS s, 'note not found' AS p FROM want WHERE slug NOT IN (SELECT s FROM n)
  UNION ALL SELECT s,'sections must be 4-6' FROM n WHERE jsonb_array_length(c->'sections') NOT BETWEEN 4 AND 6
  UNION ALL SELECT s,'quick_check must be 5-6' FROM n WHERE coalesce(jsonb_array_length(c->'quick_check'),0) NOT BETWEEN 5 AND 6
  UNION ALL SELECT s,'title must be the chapter name' FROM n WHERE title<>chapter
  UNION ALL SELECT s,'chapter_slug, sources or checked_on missing' FROM n WHERE coalesce(c->>'chapter_slug','')<>s OR coalesce(c->>'sources','')='' OR coalesce(c->>'checked_on','')=''
  UNION ALL SELECT s,'S'||i||' evidence' FROM s WHERE coalesce(x->>'evidence','') NOT IN ('official','afcat','syllabus')
  UNION ALL SELECT s,'S'||i||' over 8 formulas' FROM s WHERE jsonb_array_length(coalesce(x->'formulas','[]'))>8
  UNION ALL SELECT s,'S'||i||' table shape' FROM s WHERE x ? 'table' AND (jsonb_array_length(x->'table'->'head') NOT BETWEEN 2 AND 4 OR jsonb_array_length(x->'table'->'rows')>10
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(x->'table'->'rows') r WHERE CASE WHEN jsonb_typeof(r)='array' THEN jsonb_array_length(r)<>jsonb_array_length(x->'table'->'head') ELSE true END))
  UNION ALL SELECT s,'not covered: '||q FROM n, unnest(codes) q WHERE NOT EXISTS (SELECT 1 FROM s z, jsonb_array_elements_text(z.x->'covers') y WHERE z.s=n.s AND y::int=q)
  UNION ALL SELECT s,f||' empty' FROM t WHERE coalesce(btrim(en),'')='' OR coalesce(btrim(hi),'')=''
  UNION ALL SELECT s,f||' en '||length(en)||'>'||mx FROM t WHERE length(en)>mx
  UNION ALL SELECT s,f||' hi '||length(hi)||'>'||round(mx*1.2) FROM t WHERE length(hi)>mx*1.2
  UNION ALL SELECT s,f||' hi has no Hindi: '||left(hi,30) FROM t WHERE f !~ 'formula|table|example|check' AND hi !~ '[ऀ-ॿ]'
  UNION ALL SELECT s,f||' en has Hindi script' FROM t WHERE en ~ '[ऀ-ॿ]'
  UNION ALL SELECT s,f||' lines differ' FROM t WHERE array_length(string_to_array(en,E'\n'),1)<>array_length(string_to_array(hi,E'\n'),1)
  UNION ALL SELECT s,f||' bold marks' FROM t, unnest(array[en,hi]) z WHERE (length(z)-length(replace(z,'**','')))%4<>0 OR replace(z,'**','') ~ '\*'
  UNION ALL SELECT s,f||' numbers differ' FROM t WHERE (SELECT string_agg(m[1],',' ORDER BY m[1]) FROM regexp_matches(en,'(\d+(?:[.,]\d+)*)','g') m) IS DISTINCT FROM (SELECT string_agg(m[1],',' ORDER BY m[1]) FROM regexp_matches(hi,'(\d+(?:[.,]\d+)*)','g') m)
  UNION ALL SELECT s,f||' banned words or $' FROM t WHERE en||hi ~* '\$|guarantee|100% (sure|expected)|every year|will definitely|as we know|गारंटी|ज़रूर आएगा|हर साल'
  UNION ALL SELECT s,'whole note '||sum(length(en))||' chars, allowed 3500-6500' FROM t GROUP BY s HAVING sum(length(en)) NOT BETWEEN 3500 AND 6500)
SELECT w.slug, (SELECT bool_or(is_published) FROM n WHERE n.s=w.slug) AS published,
  (SELECT sum(length(en)) FROM t WHERE t.s=w.slug) AS en_chars, (SELECT sum(length(hi)) FROM t WHERE t.s=w.slug) AS hi_chars,
  (SELECT string_agg(p,'; ') FROM bad WHERE bad.s=w.slug) AS problems,
  (SELECT string_agg(DISTINCT m[1],' ') FROM n, t, regexp_matches(hi,'([A-Za-z]{3,})','g') m WHERE n.s=w.slug AND t.s=w.slug AND n.subject<>'English') AS english_words
FROM want w;
