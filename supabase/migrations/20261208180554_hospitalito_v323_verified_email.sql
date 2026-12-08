alter table public.hc_auth_users add column if not exists verified_email text;
create unique index if not exists hc323_verified_email_unique
  on public.hc_auth_users(verified_email) where verified_email is not null;
create unique index if not exists hc323_registered_cuil_unique
  on public.hc_auth_users((professional_registration->>'cuil'))
  where professional_registration->>'cuil' is not null;

create table if not exists public.hc323_password_reset_proofs (
  proof text primary key,
  consumed_at timestamptz not null default now()
);
alter table public.hc323_password_reset_proofs enable row level security;
revoke all on table public.hc323_password_reset_proofs from public, anon, authenticated;
grant select, insert, delete on table public.hc323_password_reset_proofs to service_role;

create or replace function public.hc323_reset_email_password(
  p_email text, p_proof text, p_hash text, p_salt text, p_iterations integer
) returns boolean language plpgsql security invoker set search_path=public,pg_temp as $$
declare account text;
begin
  select username into account from public.hc_auth_users
    where verified_email=p_email and active and not is_global_admin
    for update;
  if account is null then return false; end if;

  delete from public.hc323_password_reset_proofs where consumed_at < now() - interval '1 day';
  insert into public.hc323_password_reset_proofs(proof) values(p_proof) on conflict do nothing;
  if not found then return false; end if;

  update public.hc_auth_users set password_hash=p_hash, password_salt=p_salt,
    password_iterations=p_iterations, must_change_password=false, updated_at=now()
  where username=account;
  delete from public.hc_auth_sessions where username=account;
  return true;
end $$;
revoke all on function public.hc323_reset_email_password(text,text,text,text,integer) from public, anon, authenticated;
grant execute on function public.hc323_reset_email_password(text,text,text,text,integer) to service_role;
