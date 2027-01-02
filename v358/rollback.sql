-- El operador debe haber exportado y retirado previamente las copias de ensayo.
begin;
do $$ begin
 if exists(select 1 from hc358_vault.archives) then raise exception 'Hay respaldos pendientes de archivar'; end if;
end $$;
drop table hc358_vault.archives, hc358_vault.bindings;
drop schema hc358_vault;
drop role hc358_writer;
commit;
