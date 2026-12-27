-- Visible freemium catalogs for AFCAT and ICG AC (CGCAT), with the same rule
-- ready for every other registry subject when content exists.
--
-- Owner-approved access rule implemented here:
--   * every published 20-question chapter set in each subject's FIRST chapter
--     is explicitly free (all sets, not only Set 1);
--   * every published notes/decks listing remains visible, but only the first
--     five rows PER EXAM + SUBJECT are free, ordered by created_at then id;
--   * all other notes/decks rows are paid and require an active Pass.
--
-- The row_number expressions below are a one-time designation step only. The
-- resulting UUID-backed is_free flags are persisted; the browser never uses
-- row_number, title, block_number, registry position, or filtered position as
-- access evidence. This migration does not apply or depend on draft 061.

-- Metadata-only views let students see every published listing without exposing
-- content_json/cards_json. They are owned by postgres (which has BYPASSRLS in
-- this project); the base tables and their RLS policies remain the payload
-- authorization boundary. Only these explicit safe columns are exposed.
CREATE OR REPLACE VIEW public.notes_catalog AS
SELECT
  id, slug, exam_id, subject, chapter, title, version,
  is_free, is_published, created_at, updated_at
FROM public.notes
WHERE is_published = true;

CREATE OR REPLACE VIEW public.flashcard_decks_catalog AS
SELECT
  id, exam_id, slug, title, subject, category, version,
  is_free, is_published, created_at, updated_at
FROM public.flashcard_decks
WHERE is_published = true;

REVOKE ALL ON public.notes_catalog FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON public.flashcard_decks_catalog FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.notes_catalog TO anon, authenticated, service_role;
GRANT SELECT ON public.flashcard_decks_catalog TO anon, authenticated, service_role;

-- Keep full base-row reads restricted to free rows, active Pass holders, or
-- admins. Paid metadata is available only through the safe views above.
DROP POLICY IF EXISTS notes_select_published_or_admin ON public.notes;
CREATE POLICY notes_select_published_or_admin
ON public.notes
FOR SELECT
TO public
USING (
  public.is_admin()
  OR (
    is_published = true
    AND (is_free = true OR public.has_active_pass())
  )
);

DROP POLICY IF EXISTS flashcard_decks_read_published ON public.flashcard_decks;
CREATE POLICY flashcard_decks_read_published
ON public.flashcard_decks
FOR SELECT
TO public
USING (
  public.is_admin()
  OR (
    is_published = true
    AND (is_free = true OR public.has_active_pass())
  )
);

-- First-chapter identities come from the reviewed syllabus registries. The
-- exact exam + subject + chapter tuple prevents a same-named chapter in another
-- subject from being unlocked. Only published 20-question block sets qualify.
WITH first_chapters(exam_id, subject, chapter) AS (
  VALUES
    ('aai-je-atc', 'Physics', 'Electromagnetic Waves'),
    ('aai-je-atc', 'Maths', 'Trigonometric Functions'),
    ('aai-je-atc', 'English', 'Reading Comprehension / Cloze Test'),
    ('aai-je-atc', 'Reasoning', 'Alphanumeric & Number Series'),
    ('aai-je-atc', 'Quant', 'Number System & Simplification'),
    ('aai-je-atc', 'GK', 'Static GK'),
    ('afcat', 'General Awareness', 'Indian Polity & Constitution'),
    ('afcat', 'Verbal Ability in English', 'Grammar & Sentence Correction'),
    ('afcat', 'Numerical Ability & Reasoning', 'Number System & Simplification'),
    ('afcat', 'Military Aptitude Test', 'Odd One Out'),
    ('icg-cgcat', 'English', 'Reading Comprehension'),
    ('icg-cgcat', 'Reasoning & Numerical Ability', 'Number & Letter Series'),
    ('icg-cgcat', 'General Science & Mathematical Aptitude', 'Matter & Measurements'),
    ('icg-cgcat', 'General Knowledge', 'Ancient & Medieval History'),
    ('upsc-cds', 'English', 'Grammar Rules & Usage'),
    ('upsc-cds', 'General Knowledge', 'Indian Polity & Constitution'),
    ('upsc-cds', 'Elementary Mathematics', 'Number System & HCF-LCM'),
    ('upsc-nda', 'Mathematics', 'Sets, Relations & Functions'),
    ('upsc-nda', 'General Ability Test', 'English Grammar & Vocabulary')
)
UPDATE public.tests AS t
SET is_free = true
FROM first_chapters AS f
WHERE t.exam_id = f.exam_id
  AND t.subject = f.subject
  AND t.chapter = f.chapter
  AND t.is_published = true
  AND t.category = 'Mock'
  AND t.content_type = 'block'
  AND t.total_questions = 20;

-- Persist the selected first-five row order for notes. NULLS LAST keeps the
-- ordering deterministic even for an incomplete legacy row; id is the tie-breaker.
WITH ranked_notes AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY exam_id, subject
      ORDER BY created_at ASC NULLS LAST, id ASC
    ) AS row_number
  FROM public.notes
  WHERE is_published = true
)
UPDATE public.notes AS n
SET is_free = (r.row_number <= 5)
FROM ranked_notes AS r
WHERE n.id = r.id;

-- Persist the same rule independently for flashcard decks. Notes and decks do
-- not share row positions; each subject gets its own first five of each kind.
WITH ranked_decks AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY exam_id, subject
      ORDER BY created_at ASC NULLS LAST, id ASC
    ) AS row_number
  FROM public.flashcard_decks
  WHERE is_published = true
)
UPDATE public.flashcard_decks AS d
SET is_free = (r.row_number <= 5)
FROM ranked_decks AS r
WHERE d.id = r.id;

-- Reload PostgREST's schema cache so the two new views are available immediately.
NOTIFY pgrst, 'reload schema';

-- Read-only owner audit: each current subject should show five free rows (or
-- fewer when that subject has fewer than five published rows).
SELECT 'notes' AS kind, exam_id, subject, COUNT(*) AS published,
       COUNT(*) FILTER (WHERE is_free) AS free_rows
FROM public.notes
WHERE is_published = true
GROUP BY exam_id, subject
UNION ALL
SELECT 'decks' AS kind, exam_id, subject, COUNT(*) AS published,
       COUNT(*) FILTER (WHERE is_free) AS free_rows
FROM public.flashcard_decks
WHERE is_published = true
GROUP BY exam_id, subject
ORDER BY kind, exam_id, subject;
