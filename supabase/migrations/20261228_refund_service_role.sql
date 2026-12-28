-- 28/12/2026: applied in production after checking effective EXECUTE privileges.
-- generate.js uses the service role to call add_credits for refunds.
-- anon/authenticated had no EXECUTE; this does not grant them access.
GRANT EXECUTE ON FUNCTION public.add_credits(uuid, integer, text, text, text) TO service_role;
