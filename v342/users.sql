-- A visit may administer staff only after fresh institutional proof on this device.
alter table hc341.visits add column staff_device text references hc341.devices(digest) on delete set null;
create index hc342_grants on hc341.visits(staff_device) where staff_device is not null;
alter table hc341.events add column target_user text;
create function public.hc342_staff(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 sid text;
 dev text:=args->>'device';
 vid text:=args->>'visit';
 target text:=trim(args->>'username');
 chosen text:=args->>'role';
 registry text;
 member public.hc_auth_users%rowtype;
 grant_dev text;
 clinical constant text[]:=array['medico','enfermero','bioquimico','microbiologo','farmaceutico','imagenologo','nutricionista','hemoterapia','kinesiologo'];
 office constant text[]:=array['administrativo','contabilidad','observador','admin'];
begin
 select i.id,i.setup_password_hash into sid,registry
 from public.hc_auth_institutions i join hc341.devices d on d.site=i.id
 where d.digest=dev and i.active for update of i;
 if not found then return null;end if;
 if not exists(select from hc341.devices where digest=dev and site=sid) then return null;end if;
 select staff_device into grant_dev from hc341.visits where digest=vid and expires>now() for update;
 if not found then return null;end if;
 if op='enable' then
  if registry is null or registry is distinct from args->>'proof' then return null;end if;
  update hc341.visits set staff_device=dev where digest=vid;
  insert into hc341.events(actor,site,action) values('ADMIN',sid,'staff-enable');
  return 'true';
 end if;
 if grant_dev is distinct from dev or dev is null then return null;end if;
 if op<>'list' then
  if op not in ('create','link','remove') or coalesce(length(target),0) not between 1 and 160 or lower(target) in ('admin','hospitalito','superadmin') then return null;end if;
  if op<>'remove' and (chosen is null or not (chosen=any(clinical||office))) then return null;end if;
  if op='create' then
   if not(chosen=any(office)) or target!~'^[a-z][a-z0-9_.-]{2,79}$' or length(trim(coalesce(args->>'name',''))) not between 3 and 150 or
     coalesce(args->>'salt','')!~'^[a-f0-9]{32}$' or coalesce(args->>'digest','')!~'^[a-f0-9]{64}$' then return null;end if;
   if exists(select from public.hc_auth_users where lower(username)=target or lower(login_alias)=target) then return null;end if;
   insert into public.hc_auth_users(username,name,default_role,active,is_global_admin,legacy_migrated,password_salt,password_hash,password_iterations,must_change_password,profile)
    values(target,trim(args->>'name'),chosen,true,false,true,args->>'salt',args->>'digest',210000,true,'{}'::jsonb);
  elsif op='link' then
   begin
    select * into strict member from public.hc_auth_users where lower(username)=lower(target) or lower(login_alias)=lower(target)
       or (target~'^[0-9]{11}$' and professional_registration->>'cuil'=target) for update;
   exception when no_data_found or too_many_rows then return null;
   end;
   if member.active is not true or member.is_global_admin or member.default_role='cliente' or lower(member.username) in ('admin','hospitalito','superadmin') then return null;end if;
   if chosen=any(clinical) and coalesce(member.professional_registration->>'role',member.default_role) is distinct from chosen then return null;end if;
   target:=member.username;
  else
   update public.hc_auth_memberships m set active=false,updated_at=now() where m.institution_id=sid and m.username=target and m.active
    and exists(select from public.hc_auth_users u where u.username=m.username and not u.is_global_admin and u.default_role<>'cliente');
   if not found then return null;end if;
  end if;
  if op<>'remove' then
   insert into public.hc_auth_memberships(username,institution_id,role,active) values(target,sid,chosen,true)
    on conflict(username,institution_id) do update set active=true,role=excluded.role,updated_at=now();
  end if;
  insert into hc341.events(actor,site,action,target_user) values('ADMIN',sid,'staff-'||op,target);
 end if;
 return jsonb_build_object('site',sid,'users',coalesce((
  select jsonb_agg(jsonb_build_object('username',u.username,'name',u.name,'role',m.role) order by lower(u.name),u.username)
  from public.hc_auth_memberships m join public.hc_auth_users u on u.username=m.username
  where m.institution_id=sid and m.active and u.active and not u.is_global_admin and u.default_role<>'cliente' and lower(u.username) not in ('admin','hospitalito','superadmin')
 ),'[]'::jsonb));
exception when unique_violation then return null;
end$$;
revoke all on function public.hc342_staff(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc342_staff(text,jsonb) to service_role;
