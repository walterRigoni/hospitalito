-- Sólo PostgreSQL aislado de ensayo. Sin permisos para usuarios de la aplicación.
begin;
create role hc357_writer nologin nosuperuser nobypassrls;
create schema hc357_vault;
revoke all on schema hc357_vault from public;
grant usage on schema hc357_vault to hc357_writer;
create table hc357_vault.bindings (
 db_role name primary key, site uuid not null, side text not null check(side in ('local','cloud'))
);
create table hc357_vault.archives (
 site uuid not null, side text not null check(side in ('local','cloud')), id uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 envelope bytea not null check(octet_length(envelope) between 128 and 67108864),
 primary key(site,side,id)
);
revoke all on all tables in schema hc357_vault from public;
alter table hc357_vault.bindings enable row level security;
alter table hc357_vault.archives enable row level security;
create policy own_binding on hc357_vault.bindings for select to hc357_writer using (db_role=current_user);
create policy read_bound on hc357_vault.archives for select to hc357_writer using (
 exists(select 1 from hc357_vault.bindings b where b.db_role=current_user and b.site=archives.site and b.side=archives.side));
create policy add_bound on hc357_vault.archives for insert to hc357_writer with check (
 exists(select 1 from hc357_vault.bindings b where b.db_role=current_user and b.site=archives.site and b.side=archives.side));
grant select on hc357_vault.bindings, hc357_vault.archives to hc357_writer;
grant insert(site,side,id,envelope) on hc357_vault.archives to hc357_writer;
commit;
