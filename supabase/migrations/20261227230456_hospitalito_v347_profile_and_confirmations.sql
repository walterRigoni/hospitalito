-- Datos personales optativos. No copiar los datos de autenticación.
create table hc341.links347(
 id uuid primary key, person text references public.hc_auth_users(username) on update cascade on delete cascade,
 site text references public.hc_auth_institutions(id) on delete cascade,
 kind text not null, address text not null check(length(address) between 1 and 240),
 added timestamptz not null default now(), check(num_nonnulls(person,site)=1)
);
create index links347_user on hc341.links347(person);
create index links347_site on hc341.links347(site);
create table hc341.read347(
 site text references public.hc_auth_institutions(id) on delete cascade,
 message uuid, person text references public.hc_auth_users(username) on update cascade on delete cascade,
 received timestamptz not null default now(), confirmed timestamptz, primary key(site,message,person)
);
alter table hc341.links347 enable row level security;
alter table hc341.read347 enable row level security;
revoke all on hc341.links347,hc341.read347 from public,anon,authenticated;
create function public.hc347_social(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare sid text:=nullif(args->>'site',''); me text; target text:=nullif(args->>'peer',''); is_member boolean:=false;
 k text:=args->>'kind'; val text:=args->>'value'; who text; org text; result jsonb;
begin
 if args?'visit' then
  if not exists(select from hc341.visits where digest=args->>'visit' and expires>now())
    or not exists(select from hc341.devices d join public.hc_auth_institutions i on i.id=d.site where d.site=sid and i.active and d.digest=args->>'device') then return null;end if;
  is_member:=true;me:='admin';
 else
  select u.username into me from public.hc_auth_sessions s join public.hc_auth_users u using(username)
    where s.token_hash=args->>'token' and s.expires_at>now() and u.active and u.username<>'admin'
    and not exists(select from hc341.enrolment e where e.username=u.username and e.proof is not null);
  if not found then return null;end if;
  is_member:=exists(select from public.hc_auth_memberships m join public.hc_auth_institutions i on m.institution_id=i.id
     join public.hc_auth_users u using(username) where i.active and i.id=sid and m.username=me and m.active and not u.is_global_admin and u.default_role<>'cliente');
 end if;
 if op='directory' then
   if not is_member then return null;end if;
   select jsonb_agg(m.username order by m.username) into result from public.hc_auth_memberships m join hc341.enrolment e using(username)
     where m.institution_id=sid and m.active and e.proof is not null;
   return jsonb_build_object('pending',coalesce(result,'[]'));
 end if;
 if op in ('delivered','confirm','status') then
  if not is_member then return null;end if;
  if me<>'admin' and op<>'status' then
   insert into hc341.read347(site,message,person,confirmed)
    select sid,id,me,case when op='confirm' then now() end from public.hc_collab_messages
    where institution_id=sid and room_type='global' and room_key='global:'||sid and sender_key='seed:'||sid
    and id in (select value::uuid from jsonb_array_elements_text(args->'ids'))
    on conflict(site,message,person) do update set confirmed=excluded.confirmed where excluded.confirmed is not null and hc341.read347.confirmed is null;
  end if;
  select jsonb_agg(to_jsonb(r)) into result from (
    select message,count(*) as received,count(confirmed) as confirmed,bool_or(person=me and confirmed is not null) as mine
    from hc341.read347 where site=sid and message in (select value::uuid from jsonb_array_elements_text(args->'ids')) and (me='admin' or person=me) group by message
  )r;
  return jsonb_build_object('receipts',coalesce(result,'[]'));
 end if;
 if target is not null then
  if op<>'list' or not is_member then return null;end if;
  if target<>'admin' and not exists(select from public.hc_auth_memberships m join public.hc_auth_users u using(username)
   where m.username=target and m.institution_id=sid and m.active and u.active and not u.is_global_admin and u.default_role<>'cliente'
    and not exists(select from hc341.enrolment e where e.username=u.username and e.proof is not null)) then return null;end if;
 end if;
 if coalesce(target,me)='admin' then org:=sid;else who:=coalesce(target,me);end if;
 if op='add' then
   if k is null or k not in ('wa','tel','mobile','email','instagram','facebook','linkedin','youtube','telegram','x','tiktok','hide')
     or val is null or length(val) not between 1 and 240 or val~'[[:cntrl:]]' or (k='hide' and val not in ('phone','email')) then return null;end if;
   perform pg_advisory_xact_lock(hashtext('profile347/'||coalesce(org,who)));
   if (select count(*) from hc341.links347 where person=who or site=org)>=32 then return null;end if;
   insert into hc341.links347(id,person,site,kind,address) values((args->>'id')::uuid,who,org,k,val) on conflict do nothing;
   if not exists(select from hc341.links347 where (person=who or site=org) and id=(args->>'id')::uuid and kind=k and address=val) then return null;end if;
 elsif op='remove' then
   delete from hc341.links347 where (person=who or site=org) and id=(args->>'id')::uuid;
   if not found then return null;end if;
 elsif op is distinct from 'list' then return null;
 end if;
 select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'value',address) order by added,id) into result
   from hc341.links347 where (person=who or site=org) and (target is null or kind<>'hide');
 return jsonb_build_object('links',coalesce(result,'[]'));
end $$;
revoke all on function public.hc347_social(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc347_social(text,jsonb) to service_role;

create or replace function public.hc346_support(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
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
    perform pg_advisory_xact_lock(hashtext('trial_client/'||who));
    perform pg_advisory_xact_lock(hashtext('trial_worker/'||a));
    if exists(select from hc341.bookings346 where (client=who or worker=a) and abs(extract(epoch from slot-(args->>'slot')::timestamptz))<1800)
       then return jsonb_build_object('conflict',true);end if;
    insert into hc341.bookings346(client,worker,slot) values(who,a,(args->>'slot')::timestamptz) on conflict do nothing;
    if not found then return jsonb_build_object('conflict',true);end if;
   elsif op='accept' then
    update hc341.bookings346 set accepted=true where id=(args->>'id')::uuid and worker=who;
    if not found then return null;end if;
   end if;
   return jsonb_build_object('agenda',coalesce((select jsonb_agg(to_jsonb(x)) from (
    select id,client,worker,slot,accepted from hc341.bookings346 where client=who or worker=who order by slot,id)x),'[]'::jsonb),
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
create or replace function public.hc336_commit(p_inst text,p_actor text,p_role text,p_op uuid,p_kind text,p_changes jsonb)
returns boolean language plpgsql security invoker set search_path=pg_catalog,public as $$
declare
 c jsonb; b text; item jsonb; prev jsonb; actual jsonb; a jsonb; pid text; did text;
 reg jsonb; patient jsonb; appt jsonb; ep jsonb; transfers jsonb;
 rid text; k text; v jsonb; keys text[]; expected text[];
begin
 if coalesce(p_actor,'')='' or coalesce(p_inst,'')='' or p_op is null or p_role is null then raise exception 'Sesión inválida';end if;
 if p_kind='bed347' and p_role in ('admin','administrativo','secretaria') then
   expected=case when jsonb_array_length(p_changes)=2 then array['registry','registry'] else array['registry'] end;
 elsif p_kind='transfer' and p_role='medico' then expected=array['epicrisisFull','epicrisisTransfers','registry'];
 elsif p_role in ('admin','administrativo','secretaria') and p_kind='admit' then
   expected=case when jsonb_array_length(p_changes)=3 then array['appointments','patients','registry'] else array['patients','registry'] end;
 elsif p_role in ('admin','administrativo','secretaria') and p_kind in ('appointment','guard') then expected=array['appointments','patients'];
 else raise exception 'Operación no autorizada';end if;
 select array_agg(x->>'bucket' order by x->>'bucket') into keys from jsonb_array_elements(p_changes) x;
 if keys is distinct from expected then raise exception 'Operación incompleta';end if;
 perform pg_advisory_xact_lock(hashtextextended('hc336:'||p_inst,0));
 if exists(select from hc336_operations where institution_id=p_inst and actor=p_actor and operation_id=p_op and kind=p_kind) then return true;end if;
 perform 1 from hc_state where institution_id=p_inst and bucket in ('patients','registry','appointments','beds') and record_id='main' order by bucket for update;
 if p_kind='bed347' then
   select payload->'value' into a from hc_state where institution_id=p_inst and bucket='registry' and record_id='main' and not deleted;
   if a is null then raise exception 'Censo sin confirmar';end if;
   if jsonb_array_length(p_changes)=2 and (
      p_changes#>>'{0,old,bedId}' is distinct from p_changes#>>'{1,next,bedId}' or
      p_changes#>>'{1,old,bedId}' is distinct from p_changes#>>'{0,next,bedId}') then raise exception 'Intercambio inválido';end if;
   for c in select * from jsonb_array_elements(p_changes) loop
     prev=c->'old';item=c->'next';
     if (prev->>'active') is distinct from 'true' or coalesce(prev->>'patientId','')='' or coalesce(prev->>'id','')='' or
         prev-'bedId' is distinct from item-'bedId' or coalesce(item->>'bedId','')='' or prev->>'bedId'=item->>'bedId' or
         not exists(select from jsonb_array_elements(a) x where x=prev) then raise exception 'Cambió la internación';end if;
     if not exists(select from hc_state t cross join lateral jsonb_array_elements(t.payload->'value') x where t.institution_id=p_inst and t.bucket='beds' and t.record_id='main' and not t.deleted and x->>'id'=item->>'bedId' and coalesce(x->>'active','true')<>'false' and coalesce(x->>'deleted','false')<>'true' and coalesce(x->>'retired','false')<>'true') then raise exception 'Cama no disponible';end if;
     if exists(select from jsonb_array_elements(a) x where x->>'bedId'=item->>'bedId' and coalesce(x->>'active','true')<>'false'
        and not exists(select from jsonb_array_elements(p_changes) y where y->'old'=x)) then raise exception 'Cama ocupada';end if;
   end loop;
   select jsonb_agg(coalesce((select c347->'next' from jsonb_array_elements(p_changes) c347 where c347->'old'=x),x) order by ord) into v
   from jsonb_array_elements(a) with ordinality t(x,ord);
   update hc_state set payload=jsonb_set(payload,'{value}',v),writer=p_actor where institution_id=p_inst and bucket='registry' and record_id='main' and not deleted;
   if not found then raise exception 'Movimiento sin confirmar';end if;
   insert into hc336_operations(institution_id,actor,operation_id,kind) values(p_inst,p_actor,p_op,p_kind);
   return true;
 end if;
 for c in select * from jsonb_array_elements(p_changes) loop
   b=c->>'bucket';item=c->'next';prev=nullif(c->'old','null'::jsonb);
   if b='epicrisisFull' then ep=item;continue;elsif b='epicrisisTransfers' then transfers=item;continue;end if;
   if coalesce(item->>'id','')='' then raise exception 'Falta identificador';end if;
   select payload->'value' into a from hc_state where institution_id=p_inst and bucket=b and record_id='main' and not deleted;
   if exists(select 1 from jsonb_array_elements(a) x where x->>'id'=item->>'id' offset 1) then raise exception 'Registro duplicado. Revisá la ficha.';end if;
   select x into actual from jsonb_array_elements(a) x where x->>'id'=item->>'id';
   if actual is distinct from prev then raise exception 'Cambios de otro puesto. Actualizá antes de confirmar.';end if;
   if b='patients' then
     patient=item;
     if prev is not null and prev->>'dni'<>'' and replace(prev->>'dni','.','') is distinct from replace(item->>'dni','.','') then raise exception 'Revisá el documento original';end if;
   elsif b='appointments' then
     appt=item;
     if p_kind='guard' and coalesce(item->>'triageLevel','sin_clasificar') is distinct from coalesce(prev->>'triageLevel',prev->>'triageColor',prev->>'triage','sin_clasificar') then raise exception 'Clasificación reservada al equipo clínico';end if;
     if prev->>'patientId'<>'' and prev->>'patientId' is distinct from item->>'patientId' then raise exception 'Cambio de paciente';end if;
     if p_kind='admit' and (prev->>'status' is distinct from 'internacion_solicitada' or item->>'status' is distinct from 'internado') then raise exception 'Revisá la solicitud de Guardia';end if;
   else
     reg=item;
     if p_kind='transfer' and (prev is null or prev->>'active'='false' or
       prev-array['bedId','updatedAt','lastTransferAt','lastTransferTo'] is distinct from item-array['bedId','updatedAt','lastTransferAt','lastTransferTo']) then raise exception 'Internación no disponible';end if;
     if prev is not null and prev->>'patientId' is distinct from item->>'patientId' then raise exception 'Revisá la internación';end if;
   end if;
 end loop;
 pid=coalesce(patient->>'id',reg->>'patientId');
 if coalesce(pid,'')='' or (appt is not null and appt->>'patientId' is distinct from pid) or (reg is not null and reg->>'patientId' is distinct from pid) then raise exception 'Ficha discordante';end if;
 if patient is not null then
   did=replace(trim(patient->>'dni'),'.','');
   if (p_kind<>'appointment' or coalesce(did,'')<>'') and coalesce(trim(patient->>'dni'),'') !~ '^([0-9]+|[0-9]{1,3}([.][0-9]{3})+)$' then raise exception 'DNI inválido';end if;
   if did<>'' and exists(select from hc_state s cross join lateral jsonb_array_elements(s.payload->'value') x where s.institution_id=p_inst and s.bucket='patients' and s.record_id='main' and x->>'id'<>pid and replace(trim(x->>'dni'),'.','')=did) then raise exception 'Documento duplicado. Revisá la ficha.';end if;
 end if;
 if reg is not null then
   if reg->>'active' is distinct from 'true' or not exists(select from hc_state s cross join lateral jsonb_array_elements(s.payload->'value') x where s.institution_id=p_inst and s.bucket='beds' and s.record_id='main' and not s.deleted and x->>'id'=reg->>'bedId' and coalesce(x->>'active','true')<>'false' and coalesce(x->>'deleted','false')<>'true' and coalesce(x->>'retired','false')<>'true' and (p_kind<>'transfer' or x->>'area'=ep->>'transferArea')) then raise exception 'Cama no disponible';end if;
   if exists(select from hc_state s cross join lateral jsonb_array_elements(s.payload->'value') x where s.institution_id=p_inst and s.bucket='registry' and s.record_id='main' and coalesce(x->>'active','true')<>'false' and x->>'id'<>reg->>'id' and (x->>'patientId'=pid or x->>'bedId'=reg->>'bedId')) then raise exception 'Cama ocupada o paciente internado';end if;
 end if;
 if p_kind='appointment' then
   if coalesce(appt->>'time','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(appt->>'date','')='' or coalesce(appt->>'kind','')='guardia' then raise exception 'Turno inválido';end if;
   if coalesce((appt->>'durationMinutes')::int,30) not between 5 and 1440 then raise exception 'Duración inválida';end if;
   if exists(select from hc_state s cross join lateral jsonb_array_elements(s.payload->'value') x
    where s.institution_id=p_inst and s.bucket='appointments' and s.record_id='main' and not s.deleted
    and x->>'id'<>appt->>'id' and coalesce(x->>'status','')<>'cancelado' and coalesce(x->>'kind','')<>'guardia'
    and ((coalesce(appt->>'doctorId','')<>'' and x->>'doctorId'=appt->>'doctorId') or x->>'patientId'=pid)
    and case when x->>'time'~'^([01][0-9]|2[0-3]):[0-5][0-9]$' and x->>'date'~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
      tsrange((x->>'date')::date+(x->>'time')::time,(x->>'date')::date+(x->>'time')::time+make_interval(mins=>case when x->>'durationMinutes'~'^[1-9][0-9]{0,3}$' then (x->>'durationMinutes')::int else coalesce((appt->>'durationMinutes')::int,30) end))
      && tsrange((appt->>'date')::date+(appt->>'time')::time,(appt->>'date')::date+(appt->>'time')::time+make_interval(mins=>coalesce((appt->>'durationMinutes')::int,30))) else false end)
    then raise exception 'Horario ocupado';end if;
 elsif p_kind='guard' then
   if appt->>'kind' is distinct from 'guardia' or exists(select from hc_state s cross join lateral jsonb_array_elements(s.payload->'value') x where s.institution_id=p_inst and s.bucket='appointments' and s.record_id='main' and x->>'id'<>appt->>'id' and x->>'patientId'=pid and x->>'kind'='guardia' and x->>'status' in ('recepcionado','en_atencion','observacion','internacion_solicitada')) then raise exception 'Revisá el episodio de Guardia';end if;
 elsif p_kind='transfer' then
   if pid !~ '^[a-zA-Z0-9_-]+$' or ep->>'admissionId' is distinct from reg->>'id' or ep->>'transferBedId' is distinct from reg->>'bedId' or ep->'author'->>'id' is distinct from p_actor or ep->>'draft' is distinct from 'false' or jsonb_typeof(transfers) is distinct from 'array' then raise exception 'Transferencia incompleta';end if;
 end if;
 for c in select * from jsonb_array_elements(p_changes) loop
   k=c->>'bucket'; item=c->'next';prev=nullif(c->'old','null'::jsonb);
   if k in ('epicrisisFull','epicrisisTransfers') then
     b='clinical';rid=pid||'::'||k;
     select payload->'value' into actual from hc_state where institution_id=p_inst and bucket=b and record_id=rid for update;
     if actual is distinct from prev then raise exception 'La epicrisis cambió en otro puesto';end if;
     if k='epicrisisTransfers' and (jsonb_array_length(item)<>jsonb_array_length(coalesce(prev,'[]'::jsonb))+1 or item - (jsonb_array_length(item)-1)<>coalesce(prev,'[]'::jsonb) or (item->-1)-'id'-'createdAt' is distinct from ep) then raise exception 'Historial de transferencias inválido';end if;
     v=item;
   else
     b=k;rid='main';
     select payload->'value' into a from hc_state where institution_id=p_inst and bucket=b and record_id=rid;
     if prev is null then v=coalesce(a,'[]'::jsonb)||jsonb_build_array(item);
     else select jsonb_agg(case when x->>'id'=item->>'id' then item else x end order by ord) into v from jsonb_array_elements(a) with ordinality t(x,ord);end if;
   end if;
   insert into hc_state(institution_id,bucket,record_id,payload,writer,deleted,sort_index)
    values(p_inst,b,rid,jsonb_build_object('value',v),p_actor,false,0)
    on conflict(institution_id,bucket,record_id) do update set payload=excluded.payload,writer=p_actor,deleted=false
    returning payload->'value' into actual;
   if k in ('epicrisisFull','epicrisisTransfers') then
     if actual is distinct from item then raise exception 'No se confirmó el documento';end if;
   elsif not exists(select 1 from jsonb_array_elements(actual) x where x->>'id'=item->>'id' and x @> item) then
     raise exception 'No se confirmó la operación';
   end if;
 end loop;
 insert into hc336_operations(institution_id,actor,operation_id,kind) values(p_inst,p_actor,p_op,p_kind);
 return true;
end $$;
revoke all on function public.hc336_commit(text,text,text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.hc336_commit(text,text,text,uuid,text,jsonb) to service_role;
