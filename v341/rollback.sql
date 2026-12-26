-- Preserve the encrypted history, configured devices and audit events.
revoke execute on function public.hc341_setup(text,jsonb) from service_role;
drop function public.hc341_setup(text,jsonb);
-- Keep the revocation trigger until this release is restored or its devices retired.
