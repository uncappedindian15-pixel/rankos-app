-- Restore the intended 063/065 completion RPCs after the temporary legacy-retry
-- wrapper in 066. This is idempotent: on a database where 066 was not applied,
-- it only reasserts the original authenticated grants.

DO $revert$
BEGIN
  IF to_regprocedure('public.complete_test_attempt_legacy(uuid,uuid,text,jsonb,integer,text,integer)') IS NOT NULL THEN
    IF to_regprocedure('public.complete_test_attempt(uuid,uuid,text,jsonb,integer,text,integer)') IS NOT NULL THEN
      DROP FUNCTION public.complete_test_attempt(uuid, uuid, text, jsonb, integer, text, integer);
    END IF;
    ALTER FUNCTION public.complete_test_attempt_legacy(uuid, uuid, text, jsonb, integer, text, integer)
      RENAME TO complete_test_attempt;
  END IF;

  IF to_regprocedure('public.complete_synthetic_attempt_verified_legacy(text,jsonb)') IS NOT NULL THEN
    IF to_regprocedure('public.complete_synthetic_attempt_verified(text,jsonb)') IS NOT NULL THEN
      DROP FUNCTION public.complete_synthetic_attempt_verified(text, jsonb);
    END IF;
    ALTER FUNCTION public.complete_synthetic_attempt_verified_legacy(text, jsonb)
      RENAME TO complete_synthetic_attempt_verified;
  END IF;
END;
$revert$;

REVOKE ALL ON FUNCTION public.complete_test_attempt(uuid, uuid, text, jsonb, integer, text, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_test_attempt(uuid, uuid, text, jsonb, integer, text, integer)
  TO authenticated;
REVOKE ALL ON FUNCTION public.complete_synthetic_attempt_verified(text, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_synthetic_attempt_verified(text, jsonb)
  TO authenticated;
