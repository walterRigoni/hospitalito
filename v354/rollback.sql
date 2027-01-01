-- Disable HC354_SITES first. Export pilot state before removing it.
begin;
drop trigger if exists reset354 on public.hc_auth_institutions;
drop function if exists hc341.reset354();
drop function if exists public.hc354_bridge(text,jsonb);
drop table if exists hc341.offers354,hc341.links354;
commit;
