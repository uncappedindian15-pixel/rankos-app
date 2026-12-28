-- ============================================================================
-- Per-Partner Custom Commission Rates (3M ₹99 Pass & 1Y ₹249 Pass)
-- ============================================================================
-- Allows the owner/admin to set custom commission amounts separately for both
-- passes per partner:
--   - commission_99:  INTEGER NULL (>= 0). NULL = use automatic tier ladder (₹20/₹25/₹30).
--   - commission_249: INTEGER NULL (>= 0). NULL = use automatic tier ladder (₹55/₹65/₹80).
--
-- Backwards-compatible: existing partners keep NULL on both columns and
-- continue using the Base / Pro / Elite tier ladder automatically.
-- ============================================================================

ALTER TABLE public.partners
  ADD COLUMN IF NOT EXISTS commission_99 INTEGER CHECK (commission_99 IS NULL OR (commission_99 >= 0 AND commission_99 <= 99)),
  ADD COLUMN IF NOT EXISTS commission_249 INTEGER CHECK (commission_249 IS NULL OR (commission_249 >= 0 AND commission_249 <= 249));

-- ----------------------------------------------------------------------------
-- 1. Dedicated atomic RPC to update a partner's per-pass commission rates
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_update_partner_commission(
  p_partner_id UUID,
  p_commission_99 INTEGER DEFAULT NULL,
  p_commission_249 INTEGER DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_c99 INTEGER := CASE WHEN p_commission_99 IS NULL THEN NULL ELSE GREATEST(0, LEAST(99, p_commission_99)) END;
  v_c249 INTEGER := CASE WHEN p_commission_249 IS NULL THEN NULL ELSE GREATEST(0, LEAST(249, p_commission_249)) END;
  v_partner public.partners%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Owner admin privilege required.';
  END IF;

  IF p_partner_id IS NULL THEN
    RAISE EXCEPTION 'Partner id is required.';
  END IF;

  PERFORM set_config('app.allow_partner_system_write', 'on', true);

  UPDATE public.partners
  SET commission_99 = v_c99,
      commission_249 = v_c249,
      updated_at = now()
  WHERE id = p_partner_id
  RETURNING * INTO v_partner;

  IF v_partner.id IS NULL THEN
    RAISE EXCEPTION 'Partner not found.';
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'partner_id', v_partner.id,
    'commission_99', v_partner.commission_99,
    'commission_249', v_partner.commission_249
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_update_partner_commission(UUID, INTEGER, INTEGER) TO authenticated;
