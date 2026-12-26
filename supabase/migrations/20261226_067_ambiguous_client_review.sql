-- Fail closed when legacy rows contain the same stable client attempt id more
-- than once. A newest-row fallback could expose a different sitting's answers.
-- Exact UUID review remains the preferred path; this preserves the legacy
-- client-id route for rows that have only one unambiguous match.

CREATE OR REPLACE FUNCTION public.get_attempt_solutions_for_client_attempt(p_client_attempt_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_attempt_id uuid;
  v_attempt_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_client_attempt_id IS NULL OR btrim(p_client_attempt_id) = '' THEN
    RAISE EXCEPTION 'Client attempt id required' USING ERRCODE = '22023';
  END IF;

  SELECT count(*), max(a.id::text)::uuid
  INTO v_attempt_count, v_attempt_id
  FROM public.attempts AS a
  WHERE a.user_id = auth.uid()
    AND a.status = 'completed'
    AND (
      a.client_attempt_id = p_client_attempt_id
      OR (a.client_attempt_id IS NULL AND a.answers_json ->> 'clientId' = p_client_attempt_id)
    );

  IF v_attempt_count = 0 THEN
    RAISE EXCEPTION 'Completed attempt not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_attempt_count > 1 THEN
    RAISE EXCEPTION 'Exact attempt id required for ambiguous review' USING ERRCODE = '22023';
  END IF;
  RETURN public.get_attempt_solutions_for_attempt(v_attempt_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.get_attempt_solutions_for_client_attempt(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_solutions_for_client_attempt(text) TO authenticated;
