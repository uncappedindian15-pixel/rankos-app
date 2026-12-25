-- Fill the first list: one line per deck, with its chapter slug and the "codes" line of its task. Expected: problems = null in every row.
-- Checks form only (docs/ICG-FLASHCARDS-PLAN.md §6): facts, blind answers, the open-book proof and the 360 px render are done
-- before upload (types/flashcards.md). Sources and checked_on stay in the deck file; this table has no column for them.
WITH want(slug,codes) AS (VALUES
  ('<slug>', array[<codes>]),
  ('<slug>', array[<codes>])),
d AS (SELECT w.slug AS s, w.codes, b.title, b.category, b.is_published, b.cards_json AS c
      FROM want w JOIN public.flashcard_decks b ON b.slug='icg-'||w.slug||'-cards'),
k AS (SELECT d.s AS s, d.codes AS codes, i::int AS i, x, x->>'tag' AS tag, (x->>'code')::int AS code
      FROM d, jsonb_array_elements(c) WITH ORDINALITY t(x,i)),
raw AS (
  SELECT s, 'c'||lpad(i::text,2,'0')||' '||z.f AS f, z.mx AS mx, x->z.f AS v
  FROM k, (VALUES ('front',90),('back',200),('hint',90)) z(f,mx) WHERE k.x ? z.f),
t AS (SELECT s, f, mx, v->>'en' AS en, v->>'hi' AS hi FROM raw),
fronts AS (SELECT s, regexp_replace(lower(en),'[^[:alnum:]ऀ-ॿ]+',' ','g') AS n FROM t WHERE f ~ ' front$'),
backs AS (SELECT s, regexp_replace(lower(en),'[^[:alnum:]ऀ-ॿ]+',' ','g') AS n FROM t WHERE f ~ ' back$'),
bad AS (
  SELECT slug AS s, 'deck not found' AS p FROM want WHERE slug NOT IN (SELECT s FROM d)
  UNION ALL SELECT s,'still published' FROM d WHERE is_published
  UNION ALL SELECT s,'cards '||jsonb_array_length(c)||', must be 25' FROM d WHERE jsonb_array_length(c)<>25
  UNION ALL SELECT s,'category '||category FROM d WHERE category NOT IN ('formula','vocab','gk')
  UNION ALL SELECT s,'title empty' FROM d WHERE coalesce(btrim(title),'')=''
  UNION ALL SELECT s,'id c'||i FROM k WHERE x->>'id' IS DISTINCT FROM 'c'||lpad(i::text,2,'0')
  UNION ALL SELECT s,'tag c'||i FROM k WHERE coalesce(tag,'') NOT IN ('FORMULA','VALUE','NAME','DATE','UNIT','DEF','RULE','TRAP')
  UNION ALL SELECT s,'not covered: '||q FROM d, unnest(codes) q WHERE (SELECT count(*) FROM k WHERE k.s=d.s AND k.code=q)<2
  UNION ALL SELECT s,'code outside the task: c'||i FROM k WHERE NOT (coalesce(code,-1) = ANY (codes))
  UNION ALL SELECT s,f||' empty' FROM t WHERE coalesce(btrim(en),'')='' OR coalesce(btrim(hi),'')=''
  UNION ALL SELECT s,f||' en '||length(en)||'>'||mx FROM t WHERE length(en)>mx
  UNION ALL SELECT s,f||' hi '||length(hi)||'>'||round(mx*1.2) FROM t WHERE length(hi)>mx*1.2
  UNION ALL SELECT s,f||' Hindi script in English' FROM t WHERE en ~ '[ऀ-ॿ]'
  -- Fronts may stay in English only in a vocab (English-subject) deck, types/flashcards.md; a back or hint always explains in Hindi.
  UNION ALL SELECT s,f||' no Hindi: '||left(hi,24) FROM t WHERE hi !~ '[ऀ-ॿ]' AND en ~ '[A-Za-z]{3}'
    AND NOT (f ~ ' front$' AND EXISTS (SELECT 1 FROM d WHERE d.s=t.s AND d.category='vocab'))
  UNION ALL SELECT s,f||' line count' FROM t WHERE array_length(string_to_array(en,E'\n'),1)<>array_length(string_to_array(hi,E'\n'),1)
  UNION ALL SELECT s,f||' quote mark inside a string' FROM t WHERE en LIKE '%"%' OR hi LIKE '%"%'
  UNION ALL SELECT s,f||' bold marks' FROM t, unnest(array[en,hi]) z WHERE (length(z)-length(replace(z,'**','')))%4<>0 OR replace(z,'**','') ~ '\*'
  UNION ALL SELECT s,f||' numbers differ' FROM t WHERE (SELECT string_agg(m[1],',' ORDER BY m[1]) FROM regexp_matches(en,'(\d+(?:[.,]\d+)*)','g') m) IS DISTINCT FROM (SELECT string_agg(m[1],',' ORDER BY m[1]) FROM regexp_matches(hi,'(\d+(?:[.,]\d+)*)','g') m)
  UNION ALL SELECT s,f||' banned words or $' FROM t WHERE en||hi ~* '\$|guarantee|100% (sure|expected)|every year|will definitely|as we know|गारंटी|ज़रूर आएगा|हर साल'
  UNION ALL SELECT s,f||' front must end with ? or :' FROM t WHERE f ~ ' front$' AND btrim(en) !~ '[?:]$'
  UNION ALL SELECT s,f||' front must be one line' FROM t WHERE f ~ ' front$' AND en ~ E'\n'
  UNION ALL SELECT s,f||' front is yes/no' FROM t WHERE f ~ ' front$' AND btrim(en) ~* '^(is|are|was|were|do|does|did|can|could|has|have|had|will|would|should|shall|must)\y'
  UNION ALL SELECT s,f||' back over 2 lines' FROM t WHERE f ~ ' back$' AND array_length(string_to_array(en,E'\n'),1)>2
  UNION ALL SELECT s,f||' back ends with ?' FROM t WHERE f ~ ' back$' AND btrim(en) LIKE '%?'
  UNION ALL SELECT s,f||' time-sensitive, needs as of' FROM t WHERE f ~ ' back$' AND (en||hi) ~* '(as of|currently|at present|nowadays|today)' AND en !~* 'as of'
  UNION ALL SELECT s,'same front twice' FROM fronts GROUP BY s, n HAVING count(*)>1
  UNION ALL SELECT s,'same back twice' FROM backs GROUP BY s, n HAVING count(*)>1
  UNION ALL SELECT s,'whole deck '||sum(length(en))||' chars, allowed 1500-5200' FROM t WHERE f ~ ' (front|back|hint)$' GROUP BY s
    HAVING sum(length(en)) NOT BETWEEN 1500 AND 5200
  UNION ALL SELECT s,'fact cards '||count(*)||', need 12' FROM k WHERE tag IN ('DEF','NAME','VALUE','DATE','UNIT','FORMULA') GROUP BY s HAVING count(*)<12
  UNION ALL SELECT s,'RULE cards '||count(*)||', at most 15' FROM k WHERE tag='RULE' GROUP BY s HAVING count(*)>15
  UNION ALL SELECT s,'TRAP cards '||count(*)||', need 2' FROM k WHERE tag='TRAP' GROUP BY s HAVING count(*)<2)
SELECT w.slug, (SELECT is_published FROM d WHERE d.s=w.slug) AS published,
  (SELECT jsonb_array_length(c) FROM d WHERE d.s=w.slug) AS cards,
  (SELECT sum(length(en)) FROM t WHERE t.s=w.slug AND f ~ ' (front|back|hint)$') AS en_chars,
  (SELECT string_agg(p,'; ') FROM bad WHERE bad.s=w.slug) AS problems
FROM want w;
