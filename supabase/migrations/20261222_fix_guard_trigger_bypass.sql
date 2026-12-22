-- The guard triggers were SECURITY DEFINER, so current_user was always the owner
-- (postgres) and every check was skipped: any signed-in user could edit their own
-- pro_expires_at / role / referral fields, and partners their code and discounts.
-- As SECURITY INVOKER, current_user is the real caller. SECURITY DEFINER RPCs and
-- service_role still pass, as do the app.allow_*_system_write flags.
ALTER FUNCTION public.guard_profiles_sensitive_columns() SECURITY INVOKER;
ALTER FUNCTION public.guard_partners_self_update() SECURITY INVOKER;
