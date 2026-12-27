-- Separate identities. These tables cannot issue hc_auth_sessions or grant memberships.
create table hc341.tickets346(
 id uuid primary key, created timestamptz not null default now(), actor text not null,
 area text not null, description text not null check(length(description) between 6 and 1800),
 resolved timestamptz, resolved_by text
);
create index tickets346_time on hc341.tickets346((resolved is null),created desc);
create table hc341.trials346(
 alias text primary key, doc text unique not null, data jsonb not null,
 salt text not null, digest text not null, created_by text not null, created timestamptz default now()
);
create table hc341.sandbox346(
 digest text primary key, alias text references hc341.trials346 on delete cascade, expires timestamptz not null
);
create table hc341.bookings346(
 id uuid primary key default gen_random_uuid(), client text references hc341.trials346 on delete cascade,
 worker text references hc341.trials346 on delete cascade, slot timestamptz not null, accepted boolean default false,
 unique(worker,slot)
);
alter table hc341.tickets346 enable row level security;
alter table hc341.trials346 enable row level security;
alter table hc341.sandbox346 enable row level security;
alter table hc341.bookings346 enable row level security;
revoke all on hc341.tickets346,hc341.trials346,hc341.sandbox346,hc341.bookings346 from public,anon,authenticated;
create function public.hc346_support(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me text; owner346 boolean:=false; a text:=args->>'alias'; t hc341.trials346%rowtype;
 doc346 text:=args->>'doc'; who text; is_client boolean; data346 jsonb:=args->'data';
begin
 if op in ('salt','login') then
  select * into t from hc341.trials346 where alias=a;
  if not found then return null;end if;
  if op='salt' then return jsonb_build_object('salt',t.salt);end if;
  if (args->>'proof') is distinct from t.digest then return null;end if;
  delete from hc341.sandbox346 where expires<=now();
  insert into hc341.sandbox346 values(args->>'session',a,now()+interval '8 hours');
  return jsonb_build_object('name',t.data->>'name','role',t.data->>'role','doc',t.doc);
 end if;
 if args?'trial' then
  select alias into who from hc341.sandbox346 where digest=args->>'trial' and expires>now();
  if who is null then return null;end if;
  me:='prueba/'||who;
  if op='end' then delete from hc341.sandbox346 where digest=args->>'trial';return 'true';end if;
  if op in ('agenda','book','accept') then
   select data->>'role'='cliente' into is_client from hc341.trials346 where alias=who;
   if op='book' then
    if not is_client or not exists(select from hc341.trials346 where alias=a and data->>'role'<>'cliente')
       or (args->>'slot')::timestamptz<=now() then return null;end if;
    insert into hc341.bookings346(client,worker,slot) values(who,a,(args->>'slot')::timestamptz) on conflict do nothing;
    if not found then return jsonb_build_object('conflict',true);end if;
   elsif op='accept' then
    update hc341.bookings346 set accepted=true where id=(args->>'id')::uuid and worker=who;
    if not found then return null;end if;
   end if;
   return jsonb_build_object('agenda',coalesce((select jsonb_agg(to_jsonb(x)) from (
    select id,client,worker,slot,accepted from hc341.bookings346 where client=who or worker=who order by slot limit 100)x),'[]'::jsonb),
    'workers',case when is_client then (select jsonb_agg(alias order by alias) from hc341.trials346 where data->>'role'<>'cliente') end);
  end if;
 elsif args?'visit' then
  if not exists(select from hc341.visits where digest=args->>'visit' and expires>now()) then return null;end if;
  me:='ADMIN';
 else
  select u.username,coalesce(u.is_global_admin,false) into me,owner346
   from public.hc_auth_sessions s join public.hc_auth_users u using(username)
   where s.token_hash=args->>'token' and s.expires_at>now() and u.active
   and not exists(select from hc341.enrolment e where e.username=u.username and e.proof is not null);
  if not found then return null;end if;
 end if;
 if op='send' and not owner346 then
  insert into hc341.tickets346(id,actor,area,description) values((args->>'id')::uuid,me,args->>'area',args->>'body') on conflict do nothing;
  if not exists(select from hc341.tickets346 where id=(args->>'id')::uuid and actor=me and description=args->>'body' and area=args->>'area') then return null;end if;
  return jsonb_build_object('sent',true);
 end if;
 if owner346 is not true then return null;end if;
 if op='create' then
  if a!~'^[a-z0-9._-]{1,64}$' or doc346!~'^[0-9]+$' or length(doc346)>1024 then return null;end if;
  if exists(select from public.hc_auth_users u where
    ltrim(u.profile->>'dni','0')=ltrim(doc346,'0') or ltrim(u.professional_registration->>'dni','0')=ltrim(doc346,'0')
    or (u.username~'^[0-9]{11}$' and ltrim(substr(u.username,3,8),'0')=ltrim(doc346,'0')))
    or exists(select from hc341.enrolment e where ltrim(e.dni,'0')=ltrim(doc346,'0')) then return jsonb_build_object('duplicate',true);end if;
  insert into hc341.trials346 values(a,doc346,data346,args->>'salt',args->>'digest',me,now()) on conflict do nothing;
  if not found then return jsonb_build_object('duplicate',true);end if;
  return jsonb_build_object('username','prueba/'||a,'doc',doc346);
 end if;
 if op='resolve' then
  update hc341.tickets346 set resolved=now(),resolved_by=me where id=(args->>'id')::uuid and resolved is null;
  if not found then return null;end if;
  return 'true';
 end if;
 if op='list' then
  return jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(x)) from (
    select id,created,actor,area,description,resolved from hc341.tickets346 where (resolved is null)=(args->>'state'='open')
    order by created desc,id limit 26 offset (args->>'offset')::int)x),'[]'::jsonb));
 end if;
 return null;
end $$;
revoke all on function public.hc346_support(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc346_support(text,jsonb) to service_role;
