-- Read representation for the private sync services. Only collapse identical
-- embedded objects within one list. Keep the final occurrence (UI reads last).
create function public.hc336_unique(a jsonb) returns jsonb
language sql immutable strict set search_path=pg_catalog as $$
  select coalesce(jsonb_agg(v order by last_pos),'[]'::jsonb)
  from (select v,max(pos) last_pos from jsonb_array_elements(a) with ordinality t(v,pos)
        group by v, case when jsonb_typeof(v)='object' and
        (coalesce(v->>'profileId','')<>'' or coalesce(v->>'at','')<>'') then 0 else pos end) s
$$;
create function public.hc336_entries(a jsonb,k text) returns jsonb
language sql immutable strict set search_path=pg_catalog as $$
  select coalesce(jsonb_agg(case when jsonb_typeof(v->k)='array'
    then jsonb_set(v,array[k],public.hc336_unique(v->k)) else v end order by pos),'[]'::jsonb)
  from jsonb_array_elements(a) with ordinality t(v,pos)
$$;
create function public.hc336_plan(v jsonb) returns jsonb
language plpgsql immutable strict set search_path=pg_catalog as $$
declare k text;
begin
  foreach k in array array['infusionesContinuas','medicacionReglada','items'] loop
    if jsonb_typeof(v->k)='array' then
      v=jsonb_set(v,array[k],public.hc336_entries(v->k,'heparinAdjustmentHistory'));
    end if;
  end loop;
  return v;
end $$;
create function public.hc336_payload(b text,r text,p jsonb) returns jsonb
language plpgsql immutable strict set search_path=pg_catalog as $$
declare v jsonb; days jsonb;
begin
  if b='pharmacyDrugs' and jsonb_typeof(p->'value')='array' then
    return jsonb_set(p,'{value}',public.hc336_entries(p->'value','protocolProfiles'));
  elsif b='clinical' and r like '%::prescripciones' and jsonb_typeof(p->'value')='object' then
    v=p->'value';
    if jsonb_typeof(v->'dailySnapshots')='object' then
      select coalesce(jsonb_object_agg(key,public.hc336_plan(value)),'{}'::jsonb) into days from jsonb_each(v->'dailySnapshots');
      v=jsonb_set(v,'{dailySnapshots}',days);
    end if;
    return jsonb_set(p,'{value}',public.hc336_plan(v));
  end if;
  return p;
end $$;
create view public.hc336_sync_read with (security_invoker=true) as
  select institution_id,bucket,record_id,public.hc336_payload(bucket,record_id,payload) as payload,
         sort_index,deleted,updated_at,revision,sync_seq,writer from public.hc_state;
revoke all on public.hc336_sync_read from public,anon,authenticated;
grant select on public.hc336_sync_read to service_role;
revoke all on function public.hc336_unique(jsonb),public.hc336_entries(jsonb,text),public.hc336_plan(jsonb),public.hc336_payload(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.hc336_unique(jsonb),public.hc336_entries(jsonb,text),public.hc336_plan(jsonb),public.hc336_payload(text,text,jsonb) to service_role;
