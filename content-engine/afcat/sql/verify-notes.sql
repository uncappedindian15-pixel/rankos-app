-- AFCAT batch short-notes verifier. Read only.
-- Fill the first list with one row per note: (slug, required must_cover codes, expected is_free).
-- Expected: problems = null on every row. Also prints non-English leaks / English words inside Hindi for review.
WITH want(slug, codes, expect_free) AS (VALUES
  ('<slug>', array[<codes>], <true|false>)
),
n AS (
  SELECT w.slug AS s, w.codes, w.expect_free, b.subject, b.title, b.chapter,
         b.is_free, b.is_published, b.version, b.content_json AS c
  FROM want w
  JOIN public.notes b ON b.exam_id = 'afcat' AND b.slug = 'afcat-' || w.slug || '-notes'
),
s AS (
  SELECT s, x, i::int
  FROM n, jsonb_array_elements(c->'sections') WITH ORDINALITY t(x, i)
),
raw AS (
  SELECT s, 'exam_lens' AS f, 280 AS mx, c->'exam_lens' AS v FROM n
  UNION ALL SELECT s, 'summary', 450, c->'summary' FROM n
  UNION ALL SELECT s, 'S'||i||' '||k, m, x->k FROM s, (VALUES ('heading',50),('core_concept',460),('short_trick',240),('exam_trap',240)) z(k,m)
  UNION ALL SELECT s, 'S'||i||' example '||k, m, x->'example'->k FROM s, (VALUES ('q',220),('a',300)) z(k,m) WHERE x ? 'example'
  UNION ALL SELECT s, 'S'||i||' formula '||o, 130, y FROM s, jsonb_array_elements(x->'formulas') WITH ORDINALITY z(y,o)
  UNION ALL SELECT s, 'S'||i||' table head', 65, y FROM s, jsonb_array_elements(x->'table'->'head') y
  UNION ALL SELECT s, 'S'||i||' table row '||o, 65, y FROM s, jsonb_array_elements(x->'table'->'rows') WITH ORDINALITY z(r,o), jsonb_array_elements(r) y
  UNION ALL SELECT s, 'S'||i||' diagram_caption', 140, x->'diagram_caption' FROM s WHERE x ? 'diagram_caption'
  UNION ALL SELECT s, 'check '||o||' '||k, 180, y->k FROM n, jsonb_array_elements(c->'quick_check') WITH ORDINALITY z(y,o), unnest(array['q','a']) k
),
t AS (
  SELECT s, f, mx,
         CASE jsonb_typeof(v) WHEN 'string' THEN v#>>'{}' ELSE v->>'en' END AS en,
         CASE jsonb_typeof(v) WHEN 'string' THEN v#>>'{}' ELSE v->>'hi' END AS hi
  FROM raw
),
bad AS (
  SELECT slug AS s, 'note not found' AS p FROM want WHERE slug NOT IN (SELECT s FROM n)
  UNION ALL SELECT s, 'is_free mismatch' FROM n WHERE is_free IS DISTINCT FROM expect_free
  UNION ALL SELECT s, 'title must match chapter' FROM n WHERE title <> chapter
  UNION ALL SELECT s, 'sections must be 4-6' FROM n WHERE jsonb_array_length(c->'sections') NOT BETWEEN 4 AND 6
  UNION ALL SELECT s, 'quick_check must be 5-6' FROM n WHERE coalesce(jsonb_array_length(c->'quick_check'),0) NOT BETWEEN 5 AND 6
  UNION ALL SELECT s, 'estimated_read_mins must be 4-7' FROM n WHERE coalesce((c->>'estimated_read_mins')::int,0) NOT BETWEEN 4 AND 7
  UNION ALL SELECT s, 'chapter_slug/checked_on/sources missing' FROM n
    WHERE coalesce(c->>'chapter_slug','') <> s OR coalesce(c->>'checked_on','') !~ '^\d{4}-\d{2}-\d{2}$' OR coalesce(c->>'sources','') !~ 'https://'
  UNION ALL SELECT s, 'S'||i||' invalid evidence' FROM s WHERE coalesce(x->>'evidence','') NOT IN ('official','afcat','syllabus')
  UNION ALL SELECT s, 'S'||i||' over 8 formulas' FROM s WHERE jsonb_array_length(coalesce(x->'formulas','[]')) > 8
  UNION ALL SELECT s, 'S'||i||' bad table shape' FROM s
    WHERE x ? 'table' AND (
      jsonb_array_length(x->'table'->'head') NOT BETWEEN 2 AND 4
      OR jsonb_array_length(x->'table'->'rows') NOT BETWEEN 2 AND 10
      OR EXISTS (
        SELECT 1 FROM jsonb_array_elements(x->'table'->'rows') r
        WHERE CASE WHEN jsonb_typeof(r)='array' THEN jsonb_array_length(r)<>jsonb_array_length(x->'table'->'head') ELSE true END
      )
    )
  UNION ALL SELECT s, 'S'||i||' invalid image_url SVG' FROM s
    WHERE coalesce(x->>'image_url','') <> '' AND (
      x->>'image_url' ~ E'[\r\n]'
      OR (x->>'image_url' LIKE 'data:image/svg+xml;base64,%' AND btrim(convert_from(decode(substring(x->>'image_url' FROM 27), 'base64'), 'UTF8')) !~ '(?s)^<svg\y.*</svg>$')
    )
  UNION ALL SELECT s, 'not covered: '||q FROM n, unnest(codes) q
    WHERE NOT EXISTS (
      SELECT 1 FROM s z, jsonb_array_elements_text(coalesce(z.x->'covers','[]'::jsonb)) y
      WHERE z.s = n.s AND y::int = q
    )
  UNION ALL SELECT s, f||' empty' FROM t WHERE coalesce(btrim(en),'')='' OR coalesce(btrim(hi),'')=''
  UNION ALL SELECT s, f||' en '||length(en)||'>'||mx FROM t WHERE length(en) > mx
  UNION ALL SELECT s, f||' hi '||length(hi)||'>'||round(mx*1.2) FROM t WHERE length(hi) > round(mx*1.2)
  UNION ALL SELECT s, f||' hi lacks Devanagari' FROM t WHERE f !~ 'formula|table|example|check' AND hi !~ '[\u0900-\u097F]'
  UNION ALL SELECT s, f||' en has Devanagari' FROM t WHERE en ~ '[\u0900-\u097F]'
  UNION ALL SELECT s, f||' line count differs' FROM t
    WHERE array_length(string_to_array(en, E'\n'),1) <> array_length(string_to_array(hi, E'\n'),1)
  UNION ALL SELECT s, f||' broken bold marks' FROM t, unnest(array[en,hi]) z
    WHERE (length(z)-length(replace(z,'**','')))%4<>0 OR replace(z,'**','') ~ '\*'
  UNION ALL SELECT s, f||' numbers differ' FROM t
    WHERE (SELECT string_agg(m[1],',' ORDER BY m[1]) FROM regexp_matches(en,'(\d+(?:[.,]\d+)*)','g') m)
          IS DISTINCT FROM
          (SELECT string_agg(m[1],',' ORDER BY m[1]) FROM regexp_matches(hi,'(\d+(?:[.,]\d+)*)','g') m)
  UNION ALL SELECT s, f||' banned hype or raw $' FROM t
    WHERE en||hi ~* '\$|guarantee|100%\s*(sure|expected|chance)|every year|will definitely|as we know|गारंटी|ज़रूर आएगा|हर साल|पक्का आएगा'
  UNION ALL SELECT s, 'whole note '||sum(length(en))||' chars (allowed 3500-7000)' FROM t GROUP BY s HAVING sum(length(en)) NOT BETWEEN 3500 AND 7000
)
SELECT w.slug,
       (SELECT is_published FROM n WHERE n.s = w.slug) AS published,
       (SELECT is_free FROM n WHERE n.s = w.slug) AS is_free,
       (SELECT version FROM n WHERE n.s = w.slug) AS version,
       (SELECT sum(length(en)) FROM t WHERE t.s = w.slug) AS en_chars,
       (SELECT sum(length(hi)) FROM t WHERE t.s = w.slug) AS hi_chars,
       (SELECT md5(c::text) FROM n WHERE n.s = w.slug) AS db_md5,
       (SELECT string_agg(p, '; ') FROM bad WHERE bad.s = w.slug) AS problems,
       (SELECT string_agg(DISTINCT m[1], ' ') FROM n, t, regexp_matches(hi, '([A-Za-z]{4,})', 'g') m
        WHERE n.s = w.slug AND t.s = w.slug AND n.subject <> 'Verbal Ability in English') AS english_words
FROM want w;
