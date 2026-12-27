-- Read-only triage across published and draft AFCAT content. Review hits manually:
-- an answer letter can denote a label in the question rather than an option.
WITH papers AS (
  SELECT t.slug, t.total_questions, p.questions_json AS qs
  FROM public.tests t LEFT JOIN public.test_payloads p ON p.test_id=t.id
  WHERE t.exam_id='afcat'
), items AS (
  SELECT slug, ord, q, q->>'id' AS id,
    count(*) OVER (PARTITION BY q->>'id') AS uses,
    CASE WHEN q->>'correct_index' ~ '^[0-3]$' THEN (q->>'correct_index')::int END AS k
  FROM papers CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(qs)='array' THEN qs ELSE '[]'::jsonb END
  ) WITH ORDINALITY AS x(q,ord)
), fields AS (
  SELECT slug, ord, id, k, part, lang, q->'solution'->part->>lang AS body
  FROM items CROSS JOIN unnest(ARRAY['short_trick','detailed','exam_trap']) part
  CROSS JOIN unnest(ARRAY['en','hi']) lang
), flags AS (
  SELECT slug, 0::bigint AS ord, NULL::text AS id, 'payload size' AS issue FROM papers
  WHERE CASE WHEN jsonb_typeof(qs)='array' THEN jsonb_array_length(qs) IS DISTINCT FROM total_questions OR jsonb_array_length(qs)=0 ELSE true END
  UNION ALL SELECT slug,ord,id,'missing or repeated id' FROM items WHERE uses<>1 OR coalesce(trim(id),'')=''
  UNION ALL SELECT slug,ord,id,'invalid answer index' FROM items WHERE k IS NULL OR jsonb_typeof(q->'correct_index')<>'number'
  UNION ALL SELECT slug,ord,id,'missing stem: '||lang FROM items CROSS JOIN unnest(ARRAY['en','hi']) lang
    WHERE coalesce(trim(q->'question'->>lang),'')=''
  UNION ALL SELECT slug,ord,id,'options: '||lang FROM items CROSS JOIN unnest(ARRAY['en','hi']) lang
    WHERE CASE WHEN jsonb_typeof(q->'options'->lang)='array' THEN jsonb_array_length(q->'options'->lang)<>4 OR
      (SELECT count(DISTINCT lower(trim(o))) FROM jsonb_array_elements_text(q->'options'->lang) o WHERE trim(o)<>'')<>4 ELSE true END
  UNION ALL SELECT slug,ord,id,'missing text or language: '||part||'.'||lang FROM fields
    WHERE coalesce(trim(body),'')='' OR (lang='hi' AND body !~ '[ऀ-ॿ]')
  UNION ALL SELECT slug,ord,id,'check answer label: '||part||'.'||lang FROM fields
    CROSS JOIN LATERAL regexp_matches(body,'(?:Answer:|उत्तर:|Correct option:|सही विकल्प)\s*\(?([A-D])\)?\s*(?:[.।]|$)','g') m
    WHERE ascii(m[1])-65<>k
  UNION ALL SELECT slug,ord,id,'suspect text: '||part||'.'||lang FROM fields
    WHERE body ~ '(\mNaN\M|\mTODO\M|\[object Object\]|#REF!|�)'
)
SELECT * FROM flags ORDER BY slug,ord,issue;
