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
