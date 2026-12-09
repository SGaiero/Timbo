-- ============================================================
-- Timbo · 0005 · Privilegios base de tablas
-- ============================================================
-- Supabase normalmente crea los privilegios por defecto para
-- anon/authenticated/service_role al crear tablas en `public`. En proyectos
-- donde esos defaults no están configurados, RLS nunca se evalúa porque el rol
-- no tiene ni siquiera GRANT SELECT. Este archivo garantiza el estado esperado
-- y reafirma las restricciones de escritura de 0002 (que corren antes de estos
-- grants y por eso deben repetirse al final).

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete
  on all tables in schema public
  to anon, authenticated, service_role;

grant usage, select
  on all sequences in schema public
  to anon, authenticated, service_role;

-- ---------- Restricciones de escritura (reafirmadas) ----------
revoke insert, update, delete on public.bookings               from anon, authenticated;
revoke insert, update, delete on public.matches                from anon, authenticated;
revoke insert, update, delete on public.challenge_applications from anon, authenticated;
revoke insert, update, delete on public.team_invite_uses       from anon, authenticated;

revoke insert, delete on public.profiles from anon, authenticated;

revoke insert on public.teams  from anon, authenticated;
revoke insert on public.venues from anon, authenticated;
revoke insert, delete on public.team_members from anon, authenticated;

-- En `teams` el capitán solo puede tocar columnas seguras.
revoke update on public.teams from authenticated;
grant update (name, description, logo_url, status) on public.teams to authenticated;

-- La vista pública es para usuarios autenticados, no para anon.
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to authenticated;

-- ---------- Defaults para tablas futuras ----------
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated, service_role;
