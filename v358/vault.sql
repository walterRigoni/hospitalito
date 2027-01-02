-- Sólo PostgreSQL aislado de ensayo. Sin permisos para usuarios de la aplicación.
begin;
create role hc358_writer nologin nosuperuser nobypassrls;
create schema hc358_vault;
revoke all on schema hc358_vault from public;
grant usage on schema hc358_vault to hc358_writer;
create table hc358_vault.bindings (
 db_role name primary key, site uuid not null, side text not null check(side in ('local','cloud'))
);
create table hc358_vault.archives (
 site uuid not null, side text not null check(side in ('local','cloud')), id uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 envelope bytea not null check(octet_length(envelope) between 128 and 67108864),
 primary key(site,side,id)
);
revoke all on all tables in schema hc358_vault from public;
alter table hc358_vault.bindings enable row level security;
alter table hc358_vault.archives enable row level security;
create policy own_binding on hc358_vault.bindings for select to hc358_writer using (db_role=current_user);
create policy read_bound on hc358_vault.archives for select to hc358_writer using (
 exists(select 1 from hc358_vault.bindings b where b.db_role=current_user and b.site=archives.site and b.side=archives.side));
create policy add_bound on hc358_vault.archives for insert to hc358_writer with check (
 exists(select 1 from hc358_vault.bindings b where b.db_role=current_user and b.site=archives.site and b.side=archives.side));
grant select on hc358_vault.bindings, hc358_vault.archives to hc358_writer;
grant insert(site,side,id,envelope) on hc358_vault.archives to hc358_writer;
commit;
