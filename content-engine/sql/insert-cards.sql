-- TEMPLATE ONLY. Fill a copy outside the repo. Saves one 25-card deck hidden. Running it again replaces the draft; a published deck is never touched.
-- Then: verify-cards.sql on the hidden row (problems NULL) -> UPDATE flashcard_decks SET is_published = true WHERE slug = ... -> next.mjs --mark-cards <slug> live. The admin studio has no publish control.
-- Short form: write every bilingual text as ["english","hindi"]; it becomes {"en":..,"hi":..}. So no other list may hold exactly two
-- plain strings: keep `sources` a single string and `cards` a list of 25. The text must not contain $j$ and no string may hold a ".
-- Offer: check the filled short form with check-cards.mjs BEFORE this insert; its md5 must come back here.
WITH src AS (SELECT regexp_replace(($j${
 "category":"formula",
 "checked_on":"<yyyy-mm-dd>",
 "sources":"<url> <url>",
 "cards":[
  {"id":"c01","code":101,"tag":"FORMULA","front":["en","hi"],"back":["en","hi"],"hint":["en","hi"]}
 ]
}$j$::jsonb)::text, '\["((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)"\]', '{"en": "\1", "hi": "\2"}', 'g')::jsonb AS body)
INSERT INTO public.flashcard_decks AS d (slug,exam_id,title,subject,category,cards_json,is_free,is_published)
SELECT 'icg-<slug>-cards','icg-cgcat','<chapter name>','<section of PROGRESS.md>','<formula|vocab|gk>',body->'cards',false,false FROM src
-- New rows start paid. Apply the reviewed first-five-row designation separately;
-- never infer free access from chapter position.
-- The unique key is (exam_id, slug), not slug alone.
ON CONFLICT (exam_id, slug) DO UPDATE SET cards_json=excluded.cards_json, category=excluded.category, is_free=excluded.is_free, version=d.version+1 WHERE NOT d.is_published
RETURNING slug, version, is_published, jsonb_array_length(cards_json) AS cards, md5(cards_json::text) AS md5;
