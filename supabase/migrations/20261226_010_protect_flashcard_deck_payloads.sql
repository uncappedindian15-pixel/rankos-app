-- Protect published flashcard card bodies with the same free/Pass rule used by
-- notes and test_payloads. This is a schema migration only; applying it to the
-- live project requires the normal reviewed deployment approval.
--
-- The previous flashcard_decks_read_published policy allowed every published
-- row, including is_free = false rows, to be read by students without a Pass.
-- Keep administrator access and published-only visibility, but do not expose
-- paid cards to anonymous or non-Pass students.

DROP POLICY IF EXISTS flashcard_decks_read_published ON public.flashcard_decks;

CREATE POLICY flashcard_decks_read_published
ON public.flashcard_decks
FOR SELECT
TO public
USING (
  is_admin()
  OR (
    is_published = true
    AND (
      is_free = true
      OR public.pass_mode() = 'free_beta'
      OR public.has_active_pass()
    )
  )
);
