-- All external callers must pass through the Edge service. No credentials in the directory.
create table hc341.enrolment(
 username text primary key references public.hc_auth_users(username) on delete cascade,
 site text not null references public.hc_auth_institutions(id),
 dni text not null unique, cuil text not null unique, proof text, valid_until timestamptz
);
alter table hc341.enrolment enable row level security;
revoke all on hc341.enrolment from public,anon,authenticated;

create function public.hc343_access(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 sid text; dev text:=args->>'device'; vid text:=args->>'visit'; tok text:=args->>'token';
 q text:=lower(trim(args->>'query')); uname text:=lower(trim(args->>'username'));
 doc text:=args->>'dni'; tax text:=args->>'cuil'; chosen text:=args->>'role';
 kind text; who text; found_user text; matches int; associated boolean;
 member public.hc_auth_users%rowtype;
 clinical constant text[]:=array['medico','enfermero','bioquimico','microbiologo','farmaceutico','imagenologo','nutricionista','hemoterapia','kinesiologo'];
 office constant text[]:=array['administrativo','contabilidad','observador','admin'];
begin
 if op='activate' then
  select e.site into sid from hc341.enrolment e join public.hc_auth_users u using(username)
    join public.hc_auth_institutions i on i.id=e.site join public.hc_auth_memberships m on m.institution_id=e.site and m.username=e.username
    where e.username=uname and e.proof=args->>'proof' and e.valid_until>now() and e.cuil=tax and u.active and not u.is_global_admin and u.must_change_password and m.active and i.active for update of e;
  if not found or coalesce(args->>'salt','')!~'^[a-f0-9]{32}$' or coalesce(args->>'digest','')!~'^[a-f0-9]{64}$' then return null;end if;
  update public.hc_auth_users set password_salt=args->>'salt',password_hash=args->>'digest',password_iterations=210000,must_change_password=false,updated_at=now() where username=uname;
  update hc341.enrolment set proof=null,valid_until=null where username=uname;
  insert into hc341.events(actor,site,action) values(uname,sid,'activation');
  return 'true';
 end if;
 if op='activity' and tok is not null then
  update public.hc_auth_sessions s set expires_at=now()+interval '24 hours',last_seen_at=now()
    where token_hash=tok and expires_at>now() and expires_at<now()+interval '2 hours'
    and exists(select from public.hc_auth_users u where u.username=s.username and u.active);
  update public.hc_seed_sessions s set expires_at=now()+interval '24 hours',last_seen_at=now()
    where token_hash=tok and expires_at>now() and expires_at<now()+interval '2 hours'
    and exists(select from public.hc_auth_institutions i where i.id=s.institution_id and i.active);
  return 'true';
 end if;
 if op='personal' then
  sid:=args->>'site';
  if not exists(select from public.hc_auth_institutions where id=sid and active) then return null;end if;
  if not exists(select from public.hc_auth_sessions s join public.hc_auth_users u using(username) join public.hc_auth_memberships m using(username)
       where s.token_hash=tok and s.expires_at>now() and m.institution_id=sid and m.active and u.active and m.role in ('admin','administrativo'))
    and not exists(select from public.hc_seed_sessions where token_hash=tok and expires_at>now() and institution_id=sid) then return null;end if;
 else
  if not exists(select from hc341.visits where digest=vid and expires>now()) then return null;end if;
  if op='activity' then
   update hc341.visits set expires=now()+interval '15 minutes' where digest=vid and expires>now();
   return to_jsonb(found);
  end if;
  select i.id into sid from public.hc_auth_institutions i join hc341.devices d on d.site=i.id
    where d.digest=dev and i.active for update of i;
  if not found or not exists(select from hc341.devices where digest=dev and site=sid) then return null;end if;
  if not exists(select from hc341.visits where digest=vid and expires>now() for update) then return null;end if;
 end if;
 if op in ('search','link','create') then
  if coalesce(length(q),0) not between 3 and 160 then return null;end if;
  kind:=case when q~'^[0-9]{11}$' then 'cuil' when q~'^[0-9]{6,9}$' then 'dni' else 'username' end;
  select count(*),min(u.username) into matches,found_user from public.hc_auth_users u left join hc341.enrolment e using(username)
   where lower(u.username)=q or lower(u.login_alias)=q or
    (kind='cuil' and (u.professional_registration->>'cuil'=q or u.profile->>'cuil'=q or e.cuil=q)) or
    (kind='dni' and (u.professional_registration->>'dni'=q or u.profile->>'dni'=q or e.dni=q or (u.username~'^[0-9]{11}$' and substr(u.username,3,8)=lpad(q,8,'0'))));
  if matches>1 then return jsonb_build_object('ambiguous',true);end if;
  if found_user is not null then
   select * into member from public.hc_auth_users where username=found_user for update;
   if member.active is not true or member.is_global_admin is not false or member.default_role='cliente' or lower(found_user) in ('admin','superadmin','hospitalito') then return null;end if;
   if exists(select from hc341.enrolment where username=found_user and proof is not null and site<>sid) then return null;end if;
   select exists(select from public.hc_auth_memberships where username=found_user and institution_id=sid and active) into associated;
  end if;
  if op='search' then
   insert into hc341.events(actor,site,action,target_user) values('ADMIN',sid,'staff-search',found_user);
   if found_user is null then return jsonb_build_object('match',null,'kind',kind);end if;
   return jsonb_build_object('kind',kind,'match',jsonb_build_object(
    'name',member.name,'username',member.username,'alias',member.login_alias,'role',coalesce(member.professional_registration->>'role',member.default_role),'joined',associated,
    'dni',coalesce(member.professional_registration->>'dni',member.profile->>'dni',case when found_user~'^[0-9]{11}$' then substr(found_user,3,8) end),
    'cuil',coalesce(member.professional_registration->>'cuil',member.profile->>'cuil',case when found_user~'^[0-9]{11}$' then found_user end),
    'title',coalesce(member.professional_registration->>'professionalTitle',member.profile->>'professionalTitle'),
    'license',coalesce(member.professional_registration->>'licenseNumber',member.profile->>'licenseNumber'),
    'specialty',coalesce(member.professional_registration->>'specialty',member.profile->>'specialty')));
  end if;
 end if;
 if op in ('create','link','role') then
  if chosen is null or not (chosen=any(clinical||office)) then return null;end if;
  if op='create' then
   if matches<>0 or coalesce(uname,'')!~'^[a-z][a-z0-9_.-]{2,79}$' or uname in ('admin','hospitalito','superadmin')
    or coalesce(doc,'')!~'^[0-9]{6,8}$' or coalesce(tax,'')!~'^[0-9]{11}$' or substr(tax,3,8)<>lpad(doc,8,'0')
    or q not in (uname,doc,tax) or length(trim(coalesce(args->>'name',''))) not between 3 and 150 or coalesce(args->>'proof','')!~'^[a-f0-9]{64}$' then return null;end if;
   if exists(select from public.hc_auth_users where lower(username) in (uname,tax,doc) or lower(login_alias)=uname or professional_registration->>'cuil'=tax or professional_registration->>'dni'=doc or (username~'^[0-9]{11}$' and substr(username,3,8)=lpad(doc,8,'0')) or profile->>'dni'=doc or profile->>'cuil'=tax) then return null;end if;
   insert into public.hc_auth_users(username,name,default_role,active,is_global_admin,legacy_migrated,password_salt,password_hash,password_iterations,must_change_password,profile)
    values(uname,trim(args->>'name'),chosen,true,false,true,args->>'salt',args->>'digest',210000,true,jsonb_build_object('dni',doc,'cuil',tax));
   insert into hc341.enrolment values(uname,sid,doc,tax,args->>'proof',now()+interval '24 hours');
   who:=uname;
  else
   if op='role' then
    found_user:=args->>'username';
    if not exists(select from public.hc_auth_memberships where username=found_user and institution_id=sid and active) then return null;end if;
    select * into member from public.hc_auth_users where username=found_user and active and not is_global_admin and default_role<>'cliente';
    if not found then return null;end if;
   elsif matches<>1 or associated or found_user is distinct from args->>'username' then return null;end if;
   if chosen=any(clinical) and coalesce(member.professional_registration->>'role',member.default_role) is distinct from chosen then return null;end if;
   who:=member.username;
  end if;
  insert into public.hc_auth_memberships(username,institution_id,role,active) values(who,sid,chosen,true)
    on conflict(username,institution_id) do update set active=true,role=excluded.role,updated_at=now();
 elsif op='remove' then
  who:=args->>'username';
  update public.hc_auth_memberships m set active=false,updated_at=now() where m.institution_id=sid and m.username=who and m.active
   and exists(select from public.hc_auth_users u where u.username=m.username and not u.is_global_admin and u.default_role<>'cliente');
  if not found then return null;end if;
 elsif op='reissue' then
  who:=args->>'username';
  update hc341.enrolment e set proof=args->>'proof',valid_until=now()+interval '24 hours' where e.site=sid and e.username=who and e.proof is not null
   and exists(select from public.hc_auth_memberships where username=who and institution_id=sid and active);
  if not found then return null;end if;
 elsif op not in ('personal','list') then return null;
 end if;
 if op in ('remove','role') then
  delete from public.hc_sync_sessions where auth_institution_id=sid and username=who;
 end if;
 if op not in ('personal','list') then insert into hc341.events(actor,site,action,target_user) values('ADMIN',sid,'staff-'||op,who);end if;
 return jsonb_build_object('site',sid,'users',coalesce((
  select jsonb_agg(jsonb_build_object('username',r.username,'name',r.name,'role',r.role,'alias',r.login_alias,'pending',r.pending) order by lower(r.name),r.username)
  from (
   select u.username,u.name,m.role,u.login_alias,(e.proof is not null) pending from public.hc_auth_memberships m join public.hc_auth_users u using(username)
    left join hc341.enrolment e using(username)
    where m.institution_id=sid and m.active and u.active and not u.is_global_admin and u.default_role<>'cliente' and lower(u.username) not in ('admin','hospitalito','superadmin')
   union all
   select u.username,u.name,'cliente',u.login_alias,false from public.hc_portal_verifications v join public.hc_auth_users u using(username)
    where v.institution_id=sid and u.active and u.default_role='cliente' and v.status in ('pending','verified')
  ) r
 ),'[]'::jsonb));
end$$;
revoke all on function public.hc343_access(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc343_access(text,jsonb) to service_role;
