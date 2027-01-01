-- Pilot only. No clinical storage, tokens, addresses or patient identifiers.
begin;
create table hc341.offers354(
 site text not null references public.hc_auth_institutions(id) on delete cascade,
 proof text not null unique, agent text primary key, until_at timestamptz not null
);
create index offers354_site on hc341.offers354(site,until_at);
create table hc341.links354(
 site text primary key references public.hc_auth_institutions(id) on delete cascade,
 agent text not null unique, generation uuid not null default gen_random_uuid(),
 linked_at timestamptz not null default now(), seen_at timestamptz, seq bigint not null default 0
);
alter table hc341.offers354 enable row level security;
alter table hc341.links354 enable row level security;
revoke all on hc341.offers354,hc341.links354 from public,anon,authenticated;

create function hc341.reset354() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from hc341.offers354 where site=new.id;
 delete from hc341.links354 where site=new.id;
 if found then insert into hc341.events(actor,site,action) values('SYSTEM',new.id,'bridge-reset');end if;
 return new;
end$$;
revoke all on function hc341.reset354() from public,anon,authenticated;
create trigger reset354 after update of setup_password_hash,active on public.hc_auth_institutions
 for each row when(old.setup_password_hash is distinct from new.setup_password_hash or new.active is not true)
 execute function hc341.reset354();

create function public.hc354_bridge(op text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 sid text:=args->>'site'; dev text:=args->>'device'; proof text:=args->>'proof';
 agent_id text:=args->>'agent'; n bigint; link hc341.links354%rowtype;
begin
 if op is null or op not in ('status','pair','remove','offer','pulse') then return null;end if;
 if not exists(select from public.hc_auth_institutions where id=sid and active for share) then return null;end if;
 if op in ('status','pair','remove') then
  if not exists(select from hc341.devices where digest=dev and site=sid for share)
    or not exists(select from hc341.visits v join hc341.resume344 r on r.visit=v.digest
     join hc341.gate g on g.id and g.salt=r.gate_salt
     where v.digest=args->>'visit' and v.expires>now() and r.device=dev and r.expires>now() for share of v,r)
    then return null;end if;
 elsif coalesce(agent_id,'') !~ '^[a-f0-9]{64}$' then return null;
 end if;
 if op in ('offer','pair') and coalesce(proof,'') !~ '^[a-f0-9]{64}$' then return null;end if;
 -- Serialize only the pilot operations for this site. Never lock a clinical row.
 perform pg_advisory_xact_lock(354,hashtext(sid));
 select * into link from hc341.links354 where site=sid;
 if op='offer' then
  if link.site is not null then return null;end if;
  -- Each authorized installation has only one outstanding code.
  delete from hc341.offers354 where site=sid;
  insert into hc341.offers354 values(sid,proof,agent_id,now()+interval '10 minutes') on conflict do nothing;
  if not found then return null;end if;
  return '{"waiting":true}';
 elsif op='pulse' then
  if link.site is null then
   if exists(select from hc341.offers354 where site=sid and agent=agent_id and until_at>now()) then return '{"waiting":true}';end if;
   return null;
  end if;
  if link.agent<>agent_id or coalesce(args->>'seq','') !~ '^[1-9][0-9]{0,12}$' then return null;end if;
  n:=(args->>'seq')::bigint;
  if n=link.seq+1 then
   update hc341.links354 set seq=n,seen_at=clock_timestamp() where site=sid;
  elsif n<>link.seq then return null;end if;
  return jsonb_build_object('ack',n);
 elsif op='pair' then
  if link.site is not null then return null;end if;
  select agent into agent_id from hc341.offers354 where site=sid and offers354.proof=args->>'proof' and until_at>now();
  if not found then return null;end if;
  delete from hc341.offers354 where site=sid;
  insert into hc341.links354(site,agent) values(sid,agent_id) returning * into link;
  insert into hc341.events(actor,site,action) values('ADMIN',sid,'bridge-pair');
 elsif op='remove' then
  if link.site is null or link.generation::text is distinct from args->>'generation' then return null;end if;
  delete from hc341.links354 where site=sid;
  insert into hc341.events(actor,site,action) values('ADMIN',sid,'bridge-remove');
  return '{"linked":false}';
 end if;
 if link.site is null then return '{"linked":false}';end if;
 return jsonb_build_object('linked',true,'generation',link.generation,'at',link.linked_at,
   'seen',link.seen_at,'recent',coalesce(link.seen_at>now()-interval '3 minutes',false),'seq',link.seq);
end$$;
revoke all on function public.hc354_bridge(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc354_bridge(text,jsonb) to service_role;
commit;
