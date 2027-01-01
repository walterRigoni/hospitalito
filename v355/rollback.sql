-- Drain all local queues, verify cloud mode, export the rehearsal and stop the agents first.
begin;
do $$begin
 if exists(select from hc341.links354 where mode355<>'cloud') then raise exception 'pending handover';end if;
end$$;
drop function public.hc355_pilot(text,jsonb);
drop table hc341.practice355;
alter table hc341.links354 drop column mode355,drop column revision355,drop column applied355,
 drop column received355,drop column capable355;
commit;
