-- Access records only. No clinical tables, user records or existing passwords are rewritten.
set local lock_timeout='3s';
create schema hc337live;
revoke all on schema hc337live from public,anon,authenticated;
create table hc337live.sessions(
 id uuid primary key default gen_random_uuid(), actor text not null, site text, digest text unique not null,
 started timestamptz not null default now(), expires timestamptz not null, agent text not null default 'Sin clasificar'
);
create table hc337live.events(
 id bigint generated always as identity primary key, actor text not null,site text,
 at_time timestamptz default clock_timestamp(), kind text not null, sid uuid, agent text, seconds int
);
create table hc337live.throttle(k text primary key,n int not null,until_at timestamptz not null);
create index events337_person on hc337live.events(actor,site,at_time desc,id desc);
create index sessions337_person on hc337live.sessions(actor,site,expires);
alter table hc337live.sessions enable row level security;
alter table hc337live.events enable row level security;
alter table hc337live.throttle enable row level security;
revoke all on all tables in schema hc337live from public,anon,authenticated;
create function hc337live.login_event() returns trigger language plpgsql security definer set search_path='' as $$
declare sid uuid;
begin
 insert into hc337live.sessions(actor,digest,expires) values(new.username,new.token_hash,new.expires_at) returning id into sid;
 insert into hc337live.events(actor,kind,sid,agent) values(new.username,'login',sid,'Sin clasificar');
 return new;
exception when others then
 raise warning 'hc337 activity insert failed %',SQLSTATE;
 return new;
end$$;
create trigger hc337_login after insert on public.hc_auth_sessions for each row execute function hc337live.login_event();
create function hc337live.end_session() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from hc337live.sessions where digest=old.token_hash;
 delete from public.hc_sync_sessions where auth_token_hash=old.token_hash;
 return old;
end$$;
create trigger hc337_leave after delete on public.hc_auth_sessions for each row execute function hc337live.end_session();
create trigger hc337_leave_seed after delete on public.hc_seed_sessions for each row execute function hc337live.end_session();
create function hc337live.rotate() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from public.hc_seed_sessions where institution_id=new.id;
 update public.hc_seed_devices set revoked_at=now() where institution_id=new.id and revoked_at is null;
 delete from public.hc_sync_sessions where institution_id=new.data_institution_id and (username='admin' or actor_kind='seed');
 return new;
end$$;
create trigger hc337_rotate after update of setup_password_hash,active on public.hc_auth_institutions for each row
 when (old.setup_password_hash is distinct from new.setup_password_hash or (new.active is not true and old.active is true)) execute function hc337live.rotate();
revoke all on all functions in schema hc337live from public,anon,authenticated;

create function public.hc337_limit(p_key text,p_max int) returns boolean language plpgsql security definer set search_path='' as $$
declare hits int;
begin
 insert into hc337live.throttle as t values(p_key,1,now()+interval '5 min')
 on conflict(k) do update set n=case when t.until_at<=now() then 1 else t.n+1 end,
 until_at=case when t.until_at<=now() then now()+interval '5 min' else t.until_at end returning n into hits;
 if random()<0.01 then
  delete from hc337live.throttle where until_at<now()-interval '1 hour';
  delete from hc337live.events where at_time<now()-interval '90 days';
  delete from hc337live.sessions where expires<now();
 end if;
 return hits<=p_max;
end$$;

create function public.hc337_link(p_personal text,p_site text,p_check text,p_prior text,p_device text,p_seed text,p_agent text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u text; global_user boolean; iid text; sid uuid; expiry timestamptz:=now()+interval '24 hours';
begin
 select a.username,coalesce(x.is_global_admin,false) into u,global_user from public.hc_auth_sessions a
 join public.hc_auth_users x on x.username=a.username and x.active
 where a.token_hash=p_personal and a.expires_at>now() and a.created_at>=now()-interval '5 min'
 and lower(a.username)<>'admin' and x.default_role is distinct from 'cliente';
 if u is null then return null;end if;
 select i.id into iid from public.hc_auth_institutions i where i.id=p_site and i.active and
 (global_user or exists(select 1 from public.hc_auth_memberships m where m.username=u and m.institution_id=i.id and m.active and m.role='admin'))
 and (p_prior is not null or (i.setup_password_hash=p_check and p_check<>'')) for update;
 if iid is null then return null;end if;
 if p_prior is not null then
  update public.hc_seed_devices set last_seen_at=now() where token_hash=p_prior and institution_id=iid and revoked_at is null;
  if not found then return null;end if;
 else
  insert into public.hc_seed_devices(institution_id,token_hash) values(iid,p_device);
 end if;
 insert into public.hc_seed_sessions(institution_id,token_hash,expires_at,last_seen_at) values(iid,p_seed,expiry,now());
 insert into hc337live.sessions(actor,site,digest,expires,agent) values(u,iid,p_seed,expiry,p_agent) returning id into sid;
 insert into hc337live.events(actor,site,kind,sid,agent) values(u,iid,'login',sid,p_agent);
 return jsonb_build_object('actor',u,'expiresAt',expiry);
end$$;

create function public.hc337_personal(p_hash text,p_op text,p_args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u text; scope text; v record; a timestamptz; b timestamptz; z text; unit text; pg int; rows337 jsonb; agg jsonb;
begin
 if p_op='failed' then
  insert into hc337live.events(actor,kind,agent) select username,'failed','Sin atribuir' from public.hc_auth_users where username=p_args->>'actor' and active and lower(username)<>'admin';
  return '{}'::jsonb;
 end if;
 select s.username into u from public.hc_auth_sessions s join public.hc_auth_users x on x.username=s.username and x.active where s.token_hash=p_hash and s.expires_at>now();
 if u is null then
  select l.actor,l.site into u,scope from hc337live.sessions l join public.hc_seed_sessions s on s.token_hash=l.digest and s.institution_id=l.site
   join public.hc_auth_users x on x.username=l.actor and x.active join public.hc_auth_institutions i on i.id=l.site and i.active
   where l.digest=p_hash and s.expires_at>now() and (x.is_global_admin or exists(select 1 from public.hc_auth_memberships m where m.username=l.actor and m.institution_id=i.id and m.active and m.role='admin'));
 end if;
 if u is null or lower(u)='admin' then return null;end if;
 if p_op='label' then
  update hc337live.sessions set agent=p_args->>'agent' where digest=p_hash returning id into scope;
  update hc337live.events set agent=p_args->>'agent' where sid=scope::uuid and actor=u and kind='login';
  return '{}'::jsonb;
 elsif p_op='owner' then return jsonb_build_object('actor',u);
 elsif p_op='sessions' then
  select jsonb_agg(t) into rows337 from (select id,started,expires,agent,digest=p_hash as current from hc337live.sessions where actor=u and site is not distinct from scope and expires>now() order by started desc limit 50)t;
  return jsonb_build_object('sessions',coalesce(rows337,'[]'::jsonb));
 elsif p_op in ('logout','revoke') then
  select * into v from hc337live.sessions where actor=u and site is not distinct from scope and expires>now() and
  ((p_op='logout' and digest=p_hash) or (p_op='revoke' and id::text=p_args->>'id' and digest<>p_hash)) for update;
  if found then
   insert into hc337live.events(actor,site,kind,sid,agent,seconds) values(u,scope,case when p_op='logout' then 'logout' else 'revoked' end,v.id,v.agent,case when p_op='logout' then greatest(0,extract(epoch from now()-v.started)::int) end);
   if scope is null then delete from public.hc_auth_sessions where token_hash=v.digest and username=u;
   else delete from public.hc_seed_sessions where token_hash=v.digest and institution_id=scope;end if;
  elsif p_op='logout' and scope is null then delete from public.hc_auth_sessions where token_hash=p_hash and username=u;
  else return null;end if;
  return jsonb_build_object('closed',true);
 elsif p_op='history' then
  z:=p_args->>'zone';unit:=p_args->>'unit';pg:=(p_args->>'page')::int;
  if z is null or length(z)>64 or unit is null or unit not in ('day','week','month') or pg is null or pg not between 0 and 10000 then return null;end if;
  a:=(p_args->>'from')::date::timestamp at time zone z;
  b:=((p_args->>'to')::date+1)::timestamp at time zone z;
  if a is null or b is null or b<=a or b-a>interval '90 days 2 hours' then return null;end if;
  select jsonb_agg(t) into rows337 from (select at_time,kind,agent,seconds from hc337live.events where actor=u and site is not distinct from scope and at_time>=a and at_time<b and at_time>now()-interval '90 days' order by at_time desc,id desc limit 21 offset pg*20)t;
  select jsonb_agg(t) into agg from (select to_char(date_trunc(unit,at_time at time zone z),'YYYY-MM-DD') as label,count(*) filter(where kind='login') as logins,count(distinct sid) filter(where kind='login') as sessions,count(*) filter(where kind='failed') as failures
  from hc337live.events where actor=u and site is not distinct from scope and at_time>=a and at_time<b and at_time>now()-interval '90 days' group by 1 order by 1)t;
  return jsonb_build_object('events',coalesce(rows337,'[]'::jsonb),'series',coalesce(agg,'[]'::jsonb));
 end if;
 return null;
end$$;
revoke execute on function public.hc337_personal(text,text,jsonb),public.hc337_link(text,text,text,text,text,text,text),public.hc337_limit(text,int) from public,anon,authenticated;
grant execute on function public.hc337_personal(text,text,jsonb),public.hc337_link(text,text,text,text,text,text,text),public.hc337_limit(text,int) to service_role;
