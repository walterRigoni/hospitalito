-- Roll back the callers first. Preserve the private event ledger.
begin;
drop trigger hc337_rotate on public.hc_auth_institutions;
drop trigger hc337_leave_seed on public.hc_seed_sessions;
drop trigger hc337_leave on public.hc_auth_sessions;
drop trigger hc337_login on public.hc_auth_sessions;
drop function public.hc337_personal(text,text,jsonb),public.hc337_link(text,text,text,text,text,text,text),public.hc337_limit(text,int);
alter schema hc337live rename to hc337live_archive;
commit;
