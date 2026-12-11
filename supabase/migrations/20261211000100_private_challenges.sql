-- ============================================================
-- Timbo · 0010 · Desafíos privados + rival ve la cancha
-- ============================================================
-- 1. Un desafío puede ser público (aparece en Buscar partido) o privado
--    (solo se entra con el link).
-- 2. El equipo rival aceptado puede leer la reserva del partido para ver
--    complejo, cancha y horario.
-- 3. Resumen público de un equipo rival para mostrar en las postulaciones.

-- ---------- Visibilidad del desafío ----------
create type public.challenge_visibility as enum ('public', 'private');

alter table public.challenges
  add column visibility public.challenge_visibility not null default 'public';

create index challenges_public_search_idx
  on public.challenges (city_id, window_start)
  where status in ('open', 'negotiating') and visibility = 'public';

-- ---------- El rival de un partido puede ver la reserva ----------
-- Se usa dentro de la política RLS de `bookings`, por eso SECURITY DEFINER:
-- evita recursión al consultar `matches` (que a su vez consulta `bookings`).
create or replace function public.is_match_participant(p_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.matches m
    where m.booking_id = p_booking_id
      and (
        public.is_team_member(m.home_team_id)
        or public.is_team_member(m.away_team_id)
      )
  );
$$;

drop policy if exists bookings_read_match_rival on public.bookings;
create policy bookings_read_match_rival on public.bookings
  for select to authenticated
  using (public.is_match_participant(id));

-- ---------- Resumen del equipo rival ----------
-- Nombre del capitán, plantel y récord. No expone teléfonos.
create or replace function public.team_summaries(p_team_ids uuid[])
returns table (
  team_id      uuid,
  captain_name text,
  member_count integer,
  played       integer,
  wins         integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    (
      select p.full_name
      from public.team_members m
      join public.profiles p on p.id = m.profile_id
      where m.team_id = t.id
        and m.member_role = 'captain'
        and m.status = 'active'
      limit 1
    ),
    (
      select count(*)::integer
      from public.team_members m
      where m.team_id = t.id and m.status = 'active'
    ),
    (
      select count(*)::integer
      from public.matches m
      where m.status = 'played'
        and (m.home_team_id = t.id or m.away_team_id = t.id)
    ),
    (
      select count(*)::integer
      from public.matches m
      where m.status = 'played'
        and (
          (m.home_team_id = t.id and coalesce(m.home_score, 0) > coalesce(m.away_score, 0))
          or (m.away_team_id = t.id and coalesce(m.away_score, 0) > coalesce(m.home_score, 0))
        )
    )
  from public.teams t
  where t.id = any (p_team_ids);
$$;

-- ---------- Permisos ----------
revoke execute on function public.is_match_participant(uuid) from public, anon;
grant execute on function public.is_match_participant(uuid) to authenticated, service_role;

revoke execute on function public.team_summaries(uuid[]) from public, anon;
grant execute on function public.team_summaries(uuid[]) to authenticated, service_role;
