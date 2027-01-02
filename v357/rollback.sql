-- El operador debe haber exportado y retirado previamente las copias de ensayo.
begin;
do $$ begin
 if exists(select 1 from hc357_vault.archives) then raise exception 'Hay respaldos pendientes de archivar'; end if;
end $$;
drop table hc357_vault.archives, hc357_vault.bindings;
drop schema hc357_vault;
drop role hc357_writer;
commit;
