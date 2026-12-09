-- ============================================================
-- Timbo · 0008 · Endurecimiento de privilegios
-- ============================================================
-- Los privilegios por defecto del proyecto otorgan ALL (arwdDxtm) a
-- anon/authenticated. TRUNCATE, REFERENCES, TRIGGER y MAINTAIN NO están
-- gobernados por RLS, así que un cliente podría truncar tablas enteras y
-- saltear todas las políticas. Se revocan de los roles cliente.
-- (PostgREST no expone TRUNCATE, pero es defensa en profundidad.)

revoke truncate, references, trigger
  on all tables in schema public
  from anon, authenticated;

do $$
begin
  if current_setting('server_version_num')::int >= 170000 then
    execute 'revoke maintain on all tables in schema public from anon, authenticated';
    execute 'alter default privileges in schema public revoke maintain on tables from anon, authenticated';
  end if;
end;
$$;

alter default privileges in schema public
  revoke truncate, references, trigger on tables from anon, authenticated;

-- Catálogos abiertos: sólo lectura para clientes.
revoke insert, update, delete on public.provinces from anon, authenticated;
revoke insert, update, delete on public.cities     from anon, authenticated;
