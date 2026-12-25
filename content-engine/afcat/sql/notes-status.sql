-- Live AFCAT notes audit in Supabase (source of truth). Read only.
SELECT subject,
       count(*) AS notes,
       count(*) FILTER (WHERE is_published) AS live,
       count(*) FILTER (WHERE NOT is_published) AS draft,
       count(*) FILTER (WHERE is_free) AS free_cnt,
       count(*) FILTER (WHERE coalesce(content_json->>'checked_on','') = '') AS missing_checked_on,
       sum((SELECT count(*) FROM jsonb_array_elements(content_json->'sections') sec WHERE coalesce(sec->>'image_url','') <> '')) AS svg_diagrams
FROM public.notes
WHERE exam_id = 'afcat'
GROUP BY subject
ORDER BY subject;
