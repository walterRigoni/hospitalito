-- Restricted setup capabilities are separate from authentication and sync sessions.
create schema hc341;
revoke all on schema hc341 from public,anon,authenticated;
create table hc341.gate(id boolean primary key check(id),salt text not null,digest text not null);
create table hc341.visits(digest text primary key,expires timestamptz not null);
create table hc341.devices(digest text primary key,site text not null references public.hc_auth_institutions(id) on delete cascade);
create index hc341_devices_site on hc341.devices(site);
create table hc341.history(site text primary key references public.hc_auth_institutions(id) on delete cascade, sealed text not null);
create table hc341.events(at_time timestamptz default now(),actor text,site text,action text);
revoke all on all tables in schema hc341 from public,anon,authenticated;
alter table hc341.gate enable row level security;
alter table hc341.visits enable row level security;
alter table hc341.devices enable row level security;
alter table hc341.history enable row level security;
alter table hc341.events enable row level security;
create function hc341.rotate() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from hc341.devices where site=new.id;
 return new;
end$$;
revoke all on function hc341.rotate() from public,anon,authenticated;
create trigger hc341_rotate after update of setup_password_hash,active on public.hc_auth_institutions for each row
 when(old.setup_password_hash is distinct from new.setup_password_hash or new.active is not true) execute function hc341.rotate();

-- Called only by the setup function, which checks credentials before passing any hashes.
create function public.hc341_setup(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 st public.hc_auth_institutions%rowtype;
 user_id text; site_id text:=args->>'site'; device text:=args->>'device'; v jsonb; rev bigint;
begin
 if op='gate' then return (select jsonb_build_object('salt',salt,'digest',digest) from hc341.gate where id);end if;
 if op='start' then
  delete from hc341.visits where expires<=now();
  insert into hc341.visits values(args->>'visit',now()+interval '15 minutes');return 'true';
 end if;
 if op='end' then delete from hc341.visits where digest=args->>'visit';return 'true';end if;
 if op in ('create','reveal') then
  select u.username into user_id from public.hc_auth_sessions s join public.hc_auth_users u on s.username=u.username
    where s.token_hash=args->>'owner' and s.expires_at>now() and u.active and u.is_global_admin;
  if user_id is null then return null;end if;
  if op='create' then
   if exists(select 1 from public.hc_auth_institutions where data_institution_id=site_id) then return null;end if;
   insert into public.hc_auth_institutions(id,data_institution_id,name,display_name,description,active,legacy_migrated,created_by,setup_password_salt,setup_password_hash,setup_password_iterations)
    values(site_id,site_id,args->>'name',args->>'display',args->>'description',true,true,user_id,args->>'salt',args->>'digest',210000);
   insert into hc341.history values(site_id,args->>'sealed');
  end if;
  insert into hc341.events(actor,site,action)values(user_id,site_id,op);
  if op='create' then return 'true';end if;
  return jsonb_build_object('sealed',(select sealed from hc341.history where site=site_id));
 end if;
 if not exists(select 1 from hc341.visits where digest=args->>'visit' and expires>now()) then return null;end if;
 if op='check' then return 'true';end if;
 if op='unlink' then
  delete from hc341.devices where digest=device returning site into site_id;
  if found then insert into hc341.events(actor,site,action)values('ADMIN',site_id,op);end if;
  return 'true';
 end if;
 if op<>'bind' then select site into site_id from hc341.devices where digest=device;end if;
 select * into st from public.hc_auth_institutions where id=site_id and active for update;
 if not found then return null;end if;
 if op='bind' then
  if st.setup_password_hash is null or st.setup_password_hash is distinct from args->>'proof' then return null;end if;
  insert into hc341.devices values(device,st.id);
 elsif not exists(select 1 from hc341.devices where digest=device and site=st.id) then return null;
 elsif op='proof' then
  return jsonb_build_object('id',st.id,'salt',st.setup_password_salt,'digest',st.setup_password_hash,'iterations',st.setup_password_iterations);
 elsif op in ('save','change') then
  if st.setup_password_hash is null or st.setup_password_hash is distinct from args->>'proof' then return null;end if;
  if op='change' then
   update public.hc_auth_institutions set setup_password_hash=args->>'digest',setup_password_salt=args->>'salt',setup_password_iterations=210000,updated_at=now() where id=st.id;
   insert into hc341.devices values(args->>'replacement',st.id);
  else
   select revision into rev from public.hc_state where institution_id=st.data_institution_id and bucket='inst' and record_id='main' for update;
   if coalesce(rev,0) is distinct from (args->>'revision')::bigint then return null;end if;
   v:=jsonb_build_object('line1',args->>'line1','line2',args->>'line2','line3',args->>'line3','updatedAt',now(),'updatedBy','admin');
   if args?'logoData' then
     v:=v||jsonb_build_object('logoData',args->>'logoData');
     update public.hc_auth_institutions set logo_data=args->>'logoData',updated_at=now() where id=st.id;
   end if;
   if rev is null then
    insert into public.hc_state(institution_id,bucket,record_id,payload,sort_index,deleted,writer) values(st.data_institution_id,'inst','main',jsonb_build_object('value',v),0,false,'setup341');
   else
    update public.hc_state set payload=jsonb_set(coalesce(payload,'{}'),'{value}',coalesce(payload->'value','{}')||v),writer='setup341',deleted=false
     where institution_id=st.data_institution_id and bucket='inst' and record_id='main';
   end if;
  end if;
 elsif op<>'read' then return null;
 end if;
 if op<>'read' then insert into hc341.events(actor,site,action)values('ADMIN',st.id,op);end if;
 select payload->'value',revision into v,rev from public.hc_state where institution_id=st.data_institution_id and bucket='inst' and record_id='main' and not deleted;
 return jsonb_build_object('id',st.id,'name',st.name,'line1',coalesce(v->>'line1',st.display_name,st.name),'line2',v->>'line2','line3',v->>'line3','revision',coalesce(rev,0),'logo',coalesce(length(v->>'logoData'),length(st.logo_data),0)>0);
end$$;
revoke execute on function public.hc341_setup(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc341_setup(text,jsonb) to service_role;
