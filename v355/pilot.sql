-- Staging only. No rows in production clinical tables, no free text or real identifiers.
begin;
alter table hc341.links354
 add column mode355 text not null default 'cloud' check(mode355 in ('cloud','hybrid','draining')),
 add column revision355 integer not null default 0,
 add column applied355 integer,
 add column received355 bigint not null default 0,
 add column capable355 boolean not null default false;
create table hc341.practice355(
 site text not null references public.hc_auth_institutions(id) on delete cascade,
 generation uuid not null, ordinal bigint not null, event_id uuid not null,
 chart text not null check(chart in ('demo-1','demo-2')),
 author text not null check(author in ('medica','enfermero')),
 entry text not null check(
 (author='medica' and entry in ('evolution-1','evolution-2')) or
 (author='enfermero' and entry in ('nursing-1','nursing-2'))),
 made_at timestamptz not null, received_at timestamptz not null default clock_timestamp(),
 primary key(site,generation,ordinal), unique(site,generation,event_id)
);
alter table hc341.practice355 enable row level security;
revoke all on hc341.practice355 from public,anon,authenticated;
create function public.hc355_pilot(op text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 sid text:=args->>'site'; l hc341.links354%rowtype; reply jsonb; item jsonb;
 prior hc341.practice355%rowtype; n bigint; requested text; enabled boolean;
begin
 if op not in ('offer','pulse','pair','status','mode','remove') or op is null then return null;end if;
 if op='offer' or op='pair' then return public.hc354_bridge(op,args);end if;
 -- Never use a role supplied by the caller. Reuse device/visit or agent verification and site lock.
 reply:=public.hc354_bridge(case when op='pulse' then 'pulse' else 'status' end,args);
 if reply is null or reply ? 'waiting' or reply->>'linked'='false' then
  if op in ('status','pulse') then return reply;end if;
  return null;
 end if;
 select * into strict l from hc341.links354 where site=sid for update;
 if op in ('mode','remove') and args->>'generation' is distinct from l.generation::text then return null;end if;
 if op='remove' then
  if l.mode355<>'cloud' then return '{"blocked":true}';end if;
  return public.hc354_bridge('remove',args);
 elsif op='mode' then
  requested:=args->>'mode';
  if args->>'revision' is distinct from l.revision355::text
    or not l.capable355 or l.seen_at is null or l.seen_at<=now()-interval '3 minutes'
    or requested is null or requested not in ('cloud','hybrid')
    or l.mode355='draining' or requested=l.mode355 then return '{"blocked":true}';end if;
  l.mode355:=case when requested='cloud' then 'draining' else 'hybrid' end;
  l.revision355:=l.revision355+1;
  insert into hc341.events(actor,site,action) values('ADMIN',sid,'pilot-'||l.mode355);
 elsif op='pulse' then
  enabled:=coalesce(args->>'protocol'='355',false);
  if not enabled then
   update hc341.links354 set capable355=false where site=sid;
   return reply;
  end if;
  l.capable355:=true;
  if args->>'generation' is not null and args->>'generation'<>l.generation::text then
   raise exception 'wrong link';
  end if;
  if jsonb_typeof(args->'batch') is distinct from 'array' or jsonb_array_length(args->'batch')>32 then
   raise exception 'bad batch';
  end if;
  for item in select value from jsonb_array_elements(args->'batch') loop
   if args->>'generation' is distinct from l.generation::text then raise exception 'no link';end if;
   n:=(item->>'seq')::bigint;
   if n<=l.received355 then
    select * into strict prior from hc341.practice355 where site=sid and generation=l.generation and ordinal=n;
    if row(prior.event_id,prior.chart,prior.author,prior.entry,prior.made_at)
       is distinct from row((item->>'id')::uuid,item->>'chart',item->>'author',item->>'entry',(item->>'at')::timestamptz)
    then raise exception 'conflicting retry';end if;
   else
    if n is distinct from l.received355+1 or l.mode355='cloud' then raise exception 'sequence mismatch';end if;
    insert into hc341.practice355(site,generation,ordinal,event_id,chart,author,entry,made_at)
      values(sid,l.generation,n,(item->>'id')::uuid,item->>'chart',item->>'author',item->>'entry',(item->>'at')::timestamptz);
    l.received355:=n;
   end if;
  end loop;
  if args->>'generation'=l.generation::text and args->>'revision'=l.revision355::text then
   l.applied355:=l.revision355;
   if l.mode355='draining' and args->>'drained'=l.received355::text and jsonb_array_length(args->'batch')=0 then
    l.mode355:='cloud';l.revision355:=l.revision355+1;
    insert into hc341.events(actor,site,action) values('SERVER',sid,'pilot-cloud');
   end if;
  end if;
 end if;
 if op<>'status' then
  update hc341.links354 set mode355=l.mode355, revision355=l.revision355,
   received355=l.received355,capable355=l.capable355,applied355=l.applied355 where site=sid;
 end if;
 return reply||jsonb_build_object('generation',l.generation,'mode',l.mode355,'revision',l.revision355,
    'capable',l.capable355,'applied',coalesce(l.applied355=l.revision355,false),'confirmed',l.received355);
end$$;
revoke all on function public.hc355_pilot(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc355_pilot(text,jsonb) to service_role;
commit;
