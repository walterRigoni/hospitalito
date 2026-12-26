-- Only the setup gateway can resolve a visit and a linked device to an institutional identity.
create table hc341.workspace_profile (
 site text primary key references public.hc_auth_institutions(id) on delete cascade,
 details jsonb not null default '{}', revision bigint not null default 0
);
alter table hc341.workspace_profile enable row level security;
revoke all on hc341.workspace_profile from public,anon,authenticated;

create function public.hc344_workspace(op text,args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 sid text; vid text:=args->>'visit'; dev text:=args->>'device';
 person text:=args->>'peer'; msg text:=trim(args->>'body'); dedup uuid;
 channel text; sender_id text; target text; room text;
 field_name text:=args->>'field'; item text:=args->>'value';
 profile jsonb; rev bigint; logo text; result jsonb; sent uuid;
begin
 select i.id into sid from hc341.devices d join public.hc_auth_institutions i on i.id=d.site
  where d.digest=dev and i.active for share of i,d;
 if not found or sid is distinct from args->>'site'
  or not exists(select from hc341.visits where digest=vid and expires>now() for share) then return null;end if;
 if op='client' then
  insert into hc341.events(actor,site,action) values('ADMIN',sid,'client-authorized');
  return to_jsonb(sid);
 end if;
 if op in ('profile','field') then
  if op='field' then
   if item is null or field_name is null or field_name not in ('phone','email','photo','title') then return null;end if;
   if field_name='photo' then
    if length(item)>500000 or (item<>'' and item!~'^data:image/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$') then return null;end if;
   elsif length(item)>160 then return null;end if;
   insert into hc341.workspace_profile(site) values(sid) on conflict do nothing;
   update hc341.workspace_profile set details=jsonb_set(details,array[field_name],to_jsonb(item)),revision=revision+1
    where site=sid and revision=(args->>'revision')::bigint;
   if not found then return jsonb_build_object('conflict',true);end if;
   insert into hc341.events(actor,site,action) values('ADMIN',sid,'profile-'||field_name);
  end if;
  select details,revision into profile,rev from hc341.workspace_profile where site=sid;
  select coalesce(nullif(s.payload->'value'->>'logoData',''),i.logo_data) into logo from public.hc_auth_institutions i
    left join public.hc_state s on s.institution_id=i.data_institution_id and s.bucket='inst' and s.record_id='main' and not s.deleted where i.id=sid;
  return jsonb_build_object('details',coalesce(profile,'{}'),'revision',coalesce(rev,0),'logo',logo);
 end if;
 if op='members' then
  select jsonb_agg(jsonb_build_object('username',u.username,'name',u.name,'role',m.role) order by lower(u.name)) into result
  from public.hc_auth_memberships m join public.hc_auth_users u using(username)
  where m.institution_id=sid and m.active and u.active and not u.is_global_admin and u.default_role<>'cliente'
   and not exists(select from hc341.enrolment e where e.username=u.username and e.proof is not null);
  return jsonb_build_object('members',coalesce(result,'[]'));
 end if;
 if op is null or op not in ('messages','send') then return null;end if;
 sender_id:='seed:'||sid;
 if coalesce(person,'')='' then
  channel:='global';target:='global';room:='global:'||sid;
 else
  if not exists(select from public.hc_auth_memberships m join public.hc_auth_users u using(username)
   where m.username=person and m.institution_id=sid and m.active and u.active and not u.is_global_admin and u.default_role<>'cliente'
   and not exists(select from hc341.enrolment e where e.username=u.username and e.proof is not null)) then return null;end if;
  channel:='seed_direct';target:='user:'||person;room:='direct:'||sid||':'||sender_id||'|'||target;
 end if;
 if op='send' then
  if coalesce(length(msg),0) not between 1 and 8000 then return null;end if;
  dedup:=(args->>'id')::uuid;if dedup is null then return null;end if;
  insert into public.hc_collab_messages(institution_id,sender,sender_name,body,room_type,room_key,sender_key,recipient_key,client_id)
    values(sid,'admin','ADMIN',msg,channel,room,sender_id,target,dedup)
    on conflict(institution_id,sender,client_id) do nothing returning id into sent;
  if sent is null then
   if not exists(select from public.hc_collab_messages where institution_id=sid and sender='admin' and client_id=dedup and room_key=room and body=msg) then return null;end if;
  else
   insert into hc341.events(actor,site,action) values('ADMIN',sid,'send-'||channel);
   insert into public.hc_notifications(username,kind,title,body,payload,institution_id)
    select u.username,'message',case when channel='global' then 'Comunicado de ADMIN' else 'Mensaje de ADMIN' end,
     'Abrí el chat de tu institución para leerlo.',jsonb_build_object('from','admin','fromSeed',true,'peerKey',sender_id,'institutionId',sid,'global',channel='global'),sid
    from public.hc_auth_memberships m join public.hc_auth_users u using(username)
    where m.institution_id=sid and m.active and u.active and u.default_role<>'cliente' and not u.is_global_admin
    and (channel='global' or u.username=person)
    and not exists(select from hc341.enrolment e where e.username=u.username and e.proof is not null);
  end if;
 end if;
 select jsonb_agg(to_jsonb(m) order by m.created_at,m.id) into result from (
  select id,created_at,sender_name,body,sender_key=sender_id as mine from public.hc_collab_messages
  where institution_id=sid and room_type=channel and room_key=room
  and (channel='global' or (sender_key=sender_id and recipient_key=target) or (sender_key=target and recipient_key=sender_id))
  order by created_at desc,id desc limit 80
 ) m;
 return jsonb_build_object('messages',coalesce(result,'[]'));
end$$;
revoke all on function public.hc344_workspace(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc344_workspace(text,jsonb) to service_role;

-- A resume ticket is independent of the short-lived setup visit. A deleted device
-- invalidates its ticket. Keep the verifier only, never the bearer.
create table hc341.resume344 (
 ticket text primary key, visit text unique not null,
 device text references hc341.devices(digest) on delete cascade,
 gate_salt text not null, expires timestamptz not null
);
create index resume344_device on hc341.resume344(device);
alter table hc341.resume344 enable row level security;
revoke all on hc341.resume344 from public,anon,authenticated;
create function public.hc344_session(op text,args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v text:=args->>'visit'; d text:=args->>'device'; ticket_id text:=args->>'ticket';
 grant_row hc341.resume344%rowtype; until_date timestamptz:=now()+interval '30 days';
 who text; site_id text:=nullif(args->>'site',''); role_id text; is_owner boolean;
begin
 if op='account' then
  select u.username,u.default_role,u.is_global_admin into who,role_id,is_owner
  from public.hc_auth_sessions s join public.hc_auth_users u using(username)
  where s.token_hash=args->>'token' and s.expires_at>now() and u.active;
  if not found or (args?'username' and who is distinct from args->>'username') then return null;end if;
  if args?'kind' then
    if args->>'kind'='platform' then
      if is_owner is not true then return null;end if;
    elsif args->>'kind'='portal' then
      if role_id is distinct from 'cliente' then return null;end if;
    elsif args->>'kind'='institution' then
      if not exists(select from public.hc_auth_memberships m join public.hc_auth_institutions i on i.id=m.institution_id
       where m.username=who and m.institution_id=site_id and i.active and m.active and m.role=args->>'role') then return null;end if;
    elsif args->>'kind'<>'chooser' or role_id='cliente' or is_owner then return null;
    end if;
  end if;
  update public.hc_auth_sessions set expires_at=until_date,last_seen_at=now()
   where token_hash=args->>'token' and expires_at>now() and expires_at<until_date-interval '1 day';
  return 'true';
 elsif op='issue' then
  delete from hc341.resume344 where expires<=now();
  insert into hc341.resume344(ticket,visit,device,gate_salt,expires)
    select ticket_id,v,(select digest from hc341.devices where digest=d),g.salt,until_date
    from hc341.gate g where g.id and g.salt=args->>'salt' and exists(select from hc341.visits where digest=v and expires>now())
    on conflict(visit) do update set ticket=excluded.ticket,device=excluded.device,gate_salt=excluded.gate_salt,expires=excluded.expires;
  return to_jsonb(found);
 elsif op='end' then
  delete from hc341.resume344 where visit=v or ticket=ticket_id returning * into grant_row;
  delete from hc341.visits where digest=v or digest=grant_row.visit;
  return 'true';
 elsif op='link' then
  update hc341.resume344 set device=d where visit=v;
  return 'true';
 elsif op='resume' then
  select * into grant_row from hc341.resume344 t where t.ticket=ticket_id and t.expires>now()
   and t.device is not distinct from d and exists(select from hc341.gate g where g.id and g.salt=t.gate_salt)
   and (d is null or exists(select from hc341.devices dv join public.hc_auth_institutions i on i.id=dv.site where dv.digest=d and i.active))
   for update;
  if not found then return null;end if;
  -- A ticket can only resume its own visit. Never combine two independent keys.
  if grant_row.visit is distinct from v then return null;end if;
  insert into hc341.visits(digest,expires) values(v,now()+interval '15 minutes')
    on conflict(digest) do update set expires=excluded.expires;
  update hc341.resume344 set expires=until_date where ticket=ticket_id;
  return 'true';
 end if;
 return null;
end$$;
revoke all on function public.hc344_session(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc344_session(text,jsonb) to service_role;
