-- Only the read transformation changes. No rows or permissions are modified.
set local lock_timeout='3s';
-- Group small duplicate-heavy arrays in memory. Keep the final occurrence
-- and never fold unstamped items, scalar entries or different objects.
create or replace function public.hc336_unique(a jsonb) returns jsonb
language plpgsql immutable strict set search_path=pg_catalog as $$
declare result jsonb;
begin
  if jsonb_array_length(a)<2 then return a; end if;
  select jsonb_agg(v order by last_pos) into result
  from (select v,max(pos) last_pos from jsonb_array_elements(a) with ordinality t(v,pos)
        group by v, case when jsonb_typeof(v)='object' and
        (coalesce(v->>'profileId','')<>'' or coalesce(v->>'at','')<>'') then 0 else pos end) s;
  return result;
end $$;

-- Avoid serializing unchanged subtrees. Only arrays of length >=2 can change.
create or replace function public.hc336_entries(a jsonb,k text) returns jsonb
language plpgsql immutable strict set search_path=pg_catalog as $$
declare entry jsonb; pieces jsonb[]; nested jsonb; normalized jsonb; changed boolean:=false;
begin
  if jsonb_array_length(a)=0 then return a; end if;
  for entry in select value from jsonb_array_elements(a) loop
    nested:=entry->k;
    if jsonb_typeof(nested)='array' then
      if jsonb_array_length(nested)>1 then
        normalized:=public.hc336_unique(nested);
        if jsonb_array_length(normalized)<jsonb_array_length(nested) then
          entry:=jsonb_set(entry,array[k],normalized);
          changed:=true;
        end if;
      end if;
    end if;
    pieces:=array_append(pieces,entry);
  end loop;
  if not changed then return a; end if;
  return to_jsonb(pieces);
end $$;

create or replace function public.hc336_plan(v jsonb) returns jsonb
language plpgsql immutable strict set search_path=pg_catalog as $$
declare k text; original jsonb; cleaned jsonb;
begin
  foreach k in array array['infusionesContinuas','medicacionReglada','items'] loop
    original:=v->k;
    if jsonb_typeof(original)='array' then
      cleaned:=public.hc336_entries(original,'heparinAdjustmentHistory');
      if cleaned is distinct from original then v:=jsonb_set(v,array[k],cleaned);end if;
    end if;
  end loop;
  return v;
end $$;
create or replace function public.hc336_payload(b text,r text,p jsonb) returns jsonb
language plpgsql immutable strict set search_path=pg_catalog as $$
declare
  v jsonb; days jsonb; cleaned jsonb; day_key text; plan jsonb;
  items jsonb; last_items jsonb; last_result jsonb;
  day_keys text[]; plans jsonb[]; touched boolean:=false;
begin
  if b='pharmacyDrugs' then
    v:=p->'value';
    if jsonb_typeof(v)='array' then
      cleaned:=public.hc336_entries(v,'protocolProfiles');
      if v is distinct from cleaned then return jsonb_set(p,'{value}',cleaned);end if;
    end if;
  elsif b='clinical' and r like '%::prescripciones' then
    v:=p->'value';
    if jsonb_typeof(v)='object' then
      days:=v->'dailySnapshots';
      if jsonb_typeof(days)='object' then
        -- Iterate keys, not a materialized set of all the large original day values.
        -- Reuse the result only for identical lists in this one call. Never share across rows.
        for day_key in select jsonb_object_keys(days) loop
          plan:=days->day_key;
          items:=plan->'items';
          if jsonb_typeof(items)='array' and items=last_items then
            if last_result is distinct from items then
              plan:=jsonb_set(plan,'{items}',last_result);
              touched:=true;
            end if;
            if jsonb_typeof(plan->'infusionesContinuas')='array' or jsonb_typeof(plan->'medicacionReglada')='array' then
              cleaned:=public.hc336_plan(plan);
              if cleaned is distinct from plan then touched:=true;plan:=cleaned;end if;
            end if;
          else
            cleaned:=public.hc336_plan(plan);
            if cleaned is distinct from plan then touched:=true;plan:=cleaned;end if;
            last_items:=items;
            last_result:=plan->'items';
          end if;
          day_keys:=array_append(day_keys,day_key);
          plans:=array_append(plans,plan);
        end loop;
        if touched then
          select jsonb_object_agg(dk,dp) into cleaned from unnest(day_keys,plans) as g(dk,dp);
          v:=jsonb_set(v,'{dailySnapshots}',cleaned);
        end if;
      end if;
      return jsonb_set(p,'{value}',public.hc336_plan(v));
    end if;
  end if;
  return p;
end $$;
