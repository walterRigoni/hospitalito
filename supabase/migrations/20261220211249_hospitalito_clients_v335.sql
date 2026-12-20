-- An individual or business account does not need a clinical institution.
alter table public.hc_billing_contracts alter column institution_id drop not null;
alter table public.hc_billing_invoices alter column institution_id drop not null;
alter table public.hc_billing_contracts add constraint hc335_owner check (
 institution_id is not null or coalesce(payload->'customer'->>'kind','') in ('professional','patient','merchant')
 and nullif(trim(payload->'customer'->>'name'),'') is not null
 and (username is not null or nullif(trim(payload->'customer'->>'reference'),'') is not null));
create unique index hc335_standalone on public.hc_billing_contracts
 ((payload->'customer'->>'kind'), (coalesce(username,lower(payload->'customer'->>'reference'))))
 where institution_id is null;
create unique index hc335_institution on public.hc_billing_contracts(institution_id)
 where institution_id is not null and username is null and payload ? 'customer';

-- Compute service from current balances. Paid and void invoices never count.
create or replace function public.hc335_state(c public.hc_billing_contracts, t timestamptz default now())
returns text language plpgsql stable security invoker set search_path=pg_catalog,public as $$
declare p jsonb:=c.payload; start_at timestamptz; grace interval;begin
 if p->>'serviceState'='read_only' and (p ? 'customer' or coalesce((p->>'enabled')::boolean,false)) then return 'suspended';end if;
 start_at:=(p->>'trialEnd')::timestamptz;
 if start_at>t then return 'trial';end if;
 if not coalesce((p->>'enabled')::boolean,false) or not coalesce((select (payload->>'collectionEnabled')::boolean from public.hc_billing_settings where key='main'),false) then return 'free';end if;
 grace:=make_interval(days=>coalesce((p->>'graceDays')::integer,7));
 if exists(select 1 from public.hc_billing_invoices v where v.contract_id=c.id and v.status='pending' and v.paid_cents<v.amount_cents and v.due_at+grace<t)
 or (p ? 'customer' and start_at+grace<t and exists (
   select from generate_series(0,239) n where start_at+make_interval(months=>n)+grace<t
   and not exists(select from public.hc_billing_invoices v where v.contract_id=c.id and v.period=n::text)
 )) then
   if coalesce((p->>'autoRestrict')::boolean,false) then return 'overdue';end if;
   return 'due';
 end if;
 return 'active';
end $$;
create or replace function public.hc284_access_mode(p_data_id text,p_username text)
returns text language sql stable security invoker set search_path=pg_catalog,public as $$
 select case when exists(
 select 1 from public.hc_billing_contracts c join public.hc_auth_institutions i on i.id=c.institution_id
 where coalesce(i.data_institution_id,i.id)=p_data_id and (c.username is null or c.username=p_username)
 and public.hc335_state(c) in ('suspended','overdue')) then 'ro' else 'rw' end
$$;
create or replace function public.hc335_new_booking(patient_name text,professional_name text,site_id text)
returns boolean language sql stable security invoker set search_path=pg_catalog,public as $$
 select not exists(select from public.hc_billing_contracts c where
 ((c.institution_id is null and ((c.username=patient_name and c.payload->'customer'->>'kind'='patient')
 or (c.username=professional_name and c.payload->'customer'->>'kind'='professional')))
 or (c.institution_id=site_id and (c.username is null or c.username=professional_name)))
 and public.hc335_state(c) in ('suspended','overdue'))
$$;
create or replace function public.hc335_states() returns table(id uuid,state text)
language sql stable security invoker set search_path=pg_catalog,public as $$
 select c.id,public.hc335_state(c) from public.hc_billing_contracts c
$$;
revoke all on function public.hc335_state(public.hc_billing_contracts,timestamptz),public.hc335_states(),public.hc335_new_booking(text,text,text),public.hc284_access_mode(text,text) from public,anon,authenticated;
grant execute on function public.hc335_state(public.hc_billing_contracts,timestamptz),public.hc335_states(),public.hc335_new_booking(text,text,text),public.hc284_access_mode(text,text) to service_role;
