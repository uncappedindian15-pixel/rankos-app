-- TEMPLATE ONLY. Fill a copy outside the repo (/tmp/aatc/<slug>.sql); this repo is public.
-- AAI JE (ATC) only: every statement is scoped to exam_id = 'aai-je-atc' and to one slug.
--
-- ROW FORMAT for <QUESTIONS_JSON> (one row per question, arrays inside):
--   [difficulty, correct_index, question_en, question_hi, options_en, options_hi,
--    trick_en, trick_hi, detail_en, detail_hi, trap_en, trap_hi,
--    chapter, pyq_tag, source]
-- The JSON must not contain the text $j$.
--
-- STEP 1 (once): hidden test row + empty payload.
-- Placeholders: <SLUG> <TITLE> <CONTENT_TYPE> <MINUTES> <TOTAL> <SECTIONS_META> <YEAR> <SHIFT_LABEL> <PAPER> <IS_FREE>
WITH ins AS (
  INSERT INTO public.tests (slug, title, exam_id, category, duration_mins, total_questions,
      positive_marks, negative_marks, content_type, sections_meta,
      year, shift_label, paper, is_free, is_published)
  VALUES ('<SLUG>', '<TITLE>', 'aai-je-atc', 'PYQ', <MINUTES>, 0, 1, 0, '<CONTENT_TYPE>',
      $meta$<SECTIONS_META>$meta$::jsonb,
      <YEAR>, <SHIFT_LABEL>, <PAPER>, <IS_FREE>, false)
  ON CONFLICT (slug) DO NOTHING
  RETURNING id)
INSERT INTO public.test_payloads (test_id, questions_json)
SELECT id, '[]'::jsonb FROM ins;

-- STEP 2 (once per section, in exam order 1..6). Does nothing if the row is missing, already has this
-- section, or the earlier sections are not in place. <OFFSET> = questions already stored.
-- Placeholders: <SLUG> <SEC> <SUBJECT> <COUNT> <OFFSET> <QUESTIONS_JSON>
WITH cfg AS (SELECT '<SLUG>' AS slug, <SEC> AS sec, '<SUBJECT>' AS subject, <COUNT> AS n, <OFFSET> AS off,
    $j$<QUESTIONS_JSON>$j$::jsonb AS d),
q AS (
  SELECT count(*) AS rows_n,
    jsonb_agg(jsonb_build_object(
      'id', cfg.slug || '-q' || lpad((cfg.off + i)::text, 3, '0'),
      'pyq_tag', e->>13,
      'source', nullif(coalesce(e->>14, ''), ''),
      'subject', cfg.subject,
      'chapter', e->>12,
      'difficulty', e->>0,
      'correct_index', (e->>1)::int,
      'question', jsonb_build_object('en', e->>2, 'hi', coalesce(nullif(e->>3, ''), e->>2)),
      'options', jsonb_build_object(
        'en', e->4,
        'hi', CASE WHEN jsonb_typeof(e->5) = 'array' THEN e->5 ELSE e->4 END),
      'solution', jsonb_build_object(
        'short_trick', jsonb_build_object('en', e->>6, 'hi', e->>7),
        'detailed', jsonb_build_object('en', e->>8, 'hi', e->>9),
        'exam_trap', jsonb_build_object('en', e->>10, 'hi', e->>11))
    ) ORDER BY i) AS qs
  FROM cfg, jsonb_array_elements(cfg.d) WITH ORDINALITY AS t(e, i)),
up AS (
  UPDATE public.test_payloads p
  SET questions_json = p.questions_json || q.qs
  FROM q, cfg, public.tests t
  WHERE t.id = p.test_id
    AND t.slug = cfg.slug
    AND t.exam_id = 'aai-je-atc'
    AND NOT t.is_published
    AND q.rows_n = cfg.n
    AND jsonb_array_length(p.questions_json) = cfg.off
    AND (SELECT count(*) FROM jsonb_array_elements(q.qs) x WHERE jsonb_typeof(x) = 'object'
      AND (SELECT count(*) FROM jsonb_object_keys(x)) = 10) = cfg.n
  RETURNING p.test_id, jsonb_array_length(p.questions_json) AS total)
UPDATE public.tests t SET total_questions = up.total FROM up WHERE t.id = up.test_id
RETURNING t.slug, t.total_questions, t.is_published;
