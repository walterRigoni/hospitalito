-- Restore v342 functions and frontend first. Keep the pending activation records and audit log.
revoke execute on function public.hc343_access(text,jsonb) from service_role;
drop function public.hc343_access(text,jsonb);
