-- ============================================================
-- Timbo · 0002 · Helpers + Row Level Security
-- ============================================================

-- ---------- Helpers (SECURITY DEFINER, sin recursión de RLS) ----------
create or replace function public.is_team_member(p_team_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.team_members m
    where m.team_id = p_team_id
      and m.profile_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create or replace function public.is_team_captain(p_team_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.team_members m
    where m.team_id = p_team_id
      and m.profile_id = (select auth.uid())
      and m.status = 'active'
      and m.member_role = 'captain'
  );
$$;

create or replace function public.shares_team_with(p_profile_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.team_members me
    join public.team_members other on other.team_id = me.team_id
    where me.profile_id = (select auth.uid())
      and me.status = 'active'
      and other.profile_id = p_profile_id
      and other.status = 'active'
  );
$$;

create or replace function public.is_venue_staff(p_venue_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.venue_staff s
    where s.venue_id = p_venue_id
      and s.profile_id = (select auth.uid())
  );
$$;

create or replace function public.is_venue_owner(p_venue_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.venue_staff s
    where s.venue_id = p_venue_id
      and s.profile_id = (select auth.uid())
      and s.staff_role = 'owner'
  );
$$;

create or replace function public.is_court_staff(p_court_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.courts c
    join public.venue_staff s on s.venue_id = c.venue_id
    where c.id = p_court_id and s.profile_id = (select auth.uid())
  );
$$;

create or replace function public.is_court_public(p_court_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.courts c
    join public.venues v on v.id = c.venue_id
    where c.id = p_court_id and c.is_active and v.status = 'active'
  );
$$;

-- ---------- RLS ON ----------
alter table public.provinces             enable row level security;
alter table public.cities                enable row level security;
alter table public.profiles              enable row level security;
alter table public.teams                 enable row level security;
alter table public.team_members          enable row level security;
alter table public.team_invites          enable row level security;
alter table public.team_invite_uses      enable row level security;
alter table public.venues                enable row level security;
alter table public.venue_staff           enable row level security;
alter table public.courts                enable row level security;
alter table public.court_rates           enable row level security;
alter table public.court_availability    enable row level security;
alter table public.court_blackouts       enable row level security;
alter table public.bookings              enable row level security;
alter table public.challenges            enable row level security;
alter table public.challenge_applications enable row level security;
alter table public.matches               enable row level security;

-- ---------- Catálogos ----------
create policy provinces_read on public.provinces
  for select to anon, authenticated using (true);

create policy cities_read on public.cities
  for select to anon, authenticated using (true);

-- ---------- Perfiles ----------
create policy profiles_read_self_or_teammates on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.shares_team_with(id));

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Vista mínima para descubrimiento (postulaciones, rivales, organizadores).
-- Oculta teléfono y demás datos privados; el resto de la tabla queda bajo RLS.
create view public.public_profiles
with (security_invoker = false)
as
  select id, full_name, avatar_url, city_id
  from public.profiles;

-- ---------- Equipos ----------
create policy teams_read on public.teams
  for select to authenticated using (true);

create policy teams_update_captain on public.teams
  for update to authenticated
  using (public.is_team_captain(id))
  with check (public.is_team_captain(id));

create policy team_members_read on public.team_members
  for select to authenticated
  using (public.is_team_member(team_id));

create policy team_members_update_captain on public.team_members
  for update to authenticated
  using (public.is_team_captain(team_id))
  with check (public.is_team_captain(team_id));

create policy team_invites_read on public.team_invites
  for select to authenticated
  using (public.is_team_captain(team_id));

create policy team_invites_insert on public.team_invites
  for insert to authenticated
  with check (public.is_team_captain(team_id) and created_by = (select auth.uid()));

create policy team_invites_update on public.team_invites
  for update to authenticated
  using (public.is_team_captain(team_id))
  with check (public.is_team_captain(team_id));

create policy team_invites_delete on public.team_invites
  for delete to authenticated
  using (public.is_team_captain(team_id));

-- team_invite_uses: sin políticas → solo RPC / service_role

-- ---------- Complejos ----------
create policy venues_read_active on public.venues
  for select to anon, authenticated using (status = 'active');

create policy venues_read_staff on public.venues
  for select to authenticated using (public.is_venue_staff(id));

create policy venues_update_staff on public.venues
  for update to authenticated
  using (public.is_venue_staff(id))
  with check (public.is_venue_staff(id));

create policy venue_staff_read on public.venue_staff
  for select to authenticated
  using (profile_id = (select auth.uid()) or public.is_venue_staff(venue_id));

create policy venue_staff_manage_owner on public.venue_staff
  for all to authenticated
  using (public.is_venue_owner(venue_id))
  with check (public.is_venue_owner(venue_id));

-- ---------- Canchas ----------
create policy courts_read on public.courts
  for select to anon, authenticated
  using (public.is_court_public(id) or public.is_court_staff(id));

create policy courts_write_staff on public.courts
  for all to authenticated
  using (public.is_venue_staff(venue_id))
  with check (public.is_venue_staff(venue_id));

create policy court_rates_read on public.court_rates
  for select to anon, authenticated
  using (public.is_court_public(court_id) or public.is_court_staff(court_id));

create policy court_rates_write_staff on public.court_rates
  for all to authenticated
  using (public.is_court_staff(court_id))
  with check (public.is_court_staff(court_id));

create policy court_availability_read on public.court_availability
  for select to anon, authenticated
  using (public.is_court_public(court_id) or public.is_court_staff(court_id));

create policy court_availability_write_staff on public.court_availability
  for all to authenticated
  using (public.is_court_staff(court_id))
  with check (public.is_court_staff(court_id));

-- Los bloqueos no se exponen al público (solo se reflejan en available_slots)
create policy court_blackouts_staff on public.court_blackouts
  for all to authenticated
  using (public.is_court_staff(court_id))
  with check (public.is_court_staff(court_id));

-- ---------- Reservas ----------
-- Lectura: dueño, integrantes del equipo o staff del complejo.
-- Escritura: solo RPC (ver 0003).
create policy bookings_read_involved on public.bookings
  for select to authenticated
  using (
    profile_id = (select auth.uid())
    or (team_id is not null and public.is_team_member(team_id))
    or public.is_court_staff(court_id)
  );

-- ---------- Matchmaking ----------
create policy challenges_read on public.challenges
  for select to authenticated using (true);

create policy challenges_insert_captain on public.challenges
  for insert to authenticated
  with check (
    public.is_team_captain(team_id)
    and created_by = (select auth.uid())
    and booking_id is null -- se vincula después vía attach_booking_to_challenge
  );

-- Sin UPDATE directo: cancelar / vincular reserva / aceptar pasan por RPC.

create policy applications_read_involved on public.challenge_applications
  for select to authenticated
  using (
    public.is_team_member(team_id)
    or exists (
      select 1 from public.challenges c
      where c.id = challenge_id and public.is_team_member(c.team_id)
    )
  );

create policy matches_read_involved on public.matches
  for select to authenticated
  using (
    public.is_team_member(home_team_id)
    or public.is_team_member(away_team_id)
    or exists (
      select 1 from public.bookings b
      where b.id = booking_id and public.is_court_staff(b.court_id)
    )
  );

-- ---------- Endurecer escrituras directas ----------
revoke insert, update, delete on public.bookings               from anon, authenticated;
revoke insert, update, delete on public.matches                from anon, authenticated;
revoke insert, update, delete on public.challenge_applications from anon, authenticated;
revoke insert, update, delete on public.team_invite_uses       from anon, authenticated;
revoke insert, delete on public.profiles                       from anon, authenticated;
revoke insert on public.teams                                  from anon, authenticated;
revoke insert on public.venues                                 from anon, authenticated;
revoke insert, delete on public.team_members                   from anon, authenticated;

-- En teams, el capitán no debe poder alterar formato/ciudad/created_by:
revoke update on public.teams from authenticated;
grant update (name, description, logo_url, status) on public.teams to authenticated;

-- ---------- Grants de ejecución ----------
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
-- Helpers usados por políticas de lectura pública
grant execute on function public.is_court_public(uuid) to anon;
grant execute on function public.is_court_staff(uuid) to anon;

-- Perfil mínimo legible por usuarios autenticados (sin teléfono)
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to authenticated;
