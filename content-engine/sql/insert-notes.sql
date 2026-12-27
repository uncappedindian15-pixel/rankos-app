-- TEMPLATE ONLY. Fill a copy outside the repo. Saves one note hidden. Running it again replaces the draft; a published note is never touched.
-- Short form: write every bilingual text as ["english","hindi"]; it becomes {"en":..,"hi":..}. So no other list may hold exactly two
-- plain strings: in formulas and table rows use pairs, or plain strings in lists of another length. The text must not contain $j$.
WITH src AS (SELECT regexp_replace(($j${
 "estimated_read_mins":5,
 "exam_lens":["en","hi"],
 "summary":["en","hi"],
 "sections":[
  {"heading":["en","hi"],"evidence":"official","covers":[101,102],"core_concept":["en","hi"],
   "table":{"head":[["en","hi"],["en","hi"]],"rows":[[["en","hi"],["en","hi"]]]},
   "formulas":[["en","hi"]],"example":{"q":["en","hi"],"a":["en","hi"]},"short_trick":["en","hi"],"exam_trap":["en","hi"]}
 ],
 "quick_check":[{"q":["en","hi"],"a":["en","hi"]}],
 "checked_on":"<yyyy-mm-dd>","sources":"<url> <url>"
}$j$::jsonb)::text, '\["((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)"\]', '{"en": "\1", "hi": "\2"}', 'g')::jsonb AS body)
INSERT INTO public.notes AS n (slug,exam_id,subject,chapter,title,content_json,is_free,is_published)
SELECT 'icg-cgcat-<slug>-notes','icg-cgcat','<subject>','<chapter name>','<chapter name>',body||'{"chapter_slug":"<slug>"}',false,false FROM src
-- New rows start paid. The reviewed first-five-row access migration/designation
-- must be applied separately; never infer free access from chapter position.
ON CONFLICT (slug) DO UPDATE SET content_json=excluded.content_json, is_free=excluded.is_free, version=n.version+1 WHERE NOT n.is_published
RETURNING slug, version, is_published, jsonb_array_length(content_json->'sections') AS sections;
