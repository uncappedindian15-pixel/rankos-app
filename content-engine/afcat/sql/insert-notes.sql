-- TEMPLATE ONLY. Fill a copy outside the repo (or run check-note.mjs --sql to emit one automatically).
-- Saves ONE AFCAT chapter note as a hidden draft (is_published = false explicitly because column default is true).
-- Re-running replaces the draft and increments version; a published note is NEVER overwritten.
-- Keep text free of the SQL dollar-quote delimiter $j$.
WITH src AS (
  SELECT regexp_replace(
    ($j${
      "estimated_read_mins": 5,
      "exam_lens": ["en", "hi"],
      "summary": ["en", "hi"],
      "sections": [
        {
          "heading": ["en", "hi"],
          "evidence": "official",
          "covers": [101, 102],
          "core_concept": ["en", "hi"],
          "table": { "head": [["en", "hi"], ["en", "hi"]], "rows": [[["en", "hi"], ["en", "hi"]]] },
          "formulas": [["en", "hi"]],
          "example": { "q": ["en", "hi"], "a": ["en", "hi"] },
          "short_trick": ["en", "hi"],
          "exam_trap": ["en", "hi"]
        }
      ],
      "quick_check": [{ "q": ["en", "hi"], "a": ["en", "hi"] }],
      "checked_on": "<yyyy-mm-dd>",
      "sources": "<https-url-1> <https-url-2>"
    }$j$::jsonb)::text,
    '\["((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)"\]',
    '{"en": "\1", "hi": "\2"}',
    'g'
  )::jsonb AS body
)
INSERT INTO public.notes AS n (slug, exam_id, subject, chapter, title, content_json, is_free, is_published)
SELECT
  'afcat-<slug>-notes',
  'afcat',
  '<subject>',
  '<chapter name>',
  '<chapter name>',
  body || '{"chapter_slug":"<slug>"}'::jsonb,
  <true only for registry chapters 1-5>,
  false
FROM src
ON CONFLICT (slug) DO UPDATE SET
  content_json = excluded.content_json,
  subject = excluded.subject,
  chapter = excluded.chapter,
  title = excluded.title,
  is_free = excluded.is_free,
  version = n.version + 1,
  updated_at = now()
WHERE NOT n.is_published
RETURNING slug, version, is_free, is_published, md5(content_json::text) AS db_md5, jsonb_array_length(content_json->'sections') AS sections;
