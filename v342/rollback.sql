-- Retain the audit trail including target_user.
drop function if exists public.hc342_staff(text,jsonb);
alter table hc341.visits drop column if exists staff_device;
