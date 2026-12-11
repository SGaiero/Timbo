-- ============================================================
-- Timbo · 0012 · Invitaciones dentro de la app + plantel visible
-- ============================================================
-- 1. El plantel de un equipo se puede ver desde la app (nombre, avatar,
--    rol, dorsal y posición), sin exponer teléfonos ni datos privados.
-- 2. Un capitán puede buscar jugadores y enviarles una invitación interna
--    para sumarse al equipo.
-- 3. Un capitán puede buscar equipos rivales e invitarlos a un desafío
--    interno, sin depender de compartir un link.

-- ---------- Estados de invitación ----------
create type public.invitation_status as enum (
  'pending',
  'accepted',
  'declined',
  'cancelled'
);

-- ---------- Invitaciones a un equipo ----------
create table public.team_invitations (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams (id)    on delete cascade,
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  invited_by  uuid not null references public.profiles (id) on delete cascade,
  message     text check (message is null or char_length(message) <= 240),
  status      public.invitation_status not null default 'pending',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  responded_at timestamptz
);

create unique index team_invitations_pending_unique
  on public.team_invitations (team_id, profile_id)
  where status = 'pending';
create index team_invitations_profile_idx
  on public.team_invitations (profile_id)
  where status = 'pending';

-- ---------- Invitaciones a un desafío ----------
create table public.challenge_invitations (
  id           uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  team_id      uuid not null references public.teams (id)      on delete cascade,
  invited_by   uuid not null references public.profiles (id)   on delete cascade,
  message      text check (message is null or char_length(message) <= 240),
  status       public.invitation_status not null default 'pending',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  responded_at timestamptz
);

create unique index challenge_invitations_pending_unique
  on public.challenge_invitations (challenge_id, team_id)
  where status = 'pending';
create index challenge_invitations_team_idx
  on public.challenge_invitations (team_id)
  where status = 'pending';

create trigger set_updated_at before update on public.team_invitations
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.challenge_invitations
  for each row execute function public.set_updated_at();

-- ---------- RLS ----------
alter table public.team_invitations      enable row level security;
alter table public.challenge_invitations enable row level security;

create policy team_invitations_read on public.team_invitations
  for select to authenticated
  using (
    profile_id = (select auth.uid())
    or public.is_team_captain(team_id)
  );

create policy challenge_invitations_read on public.challenge_invitations
  for select to authenticated
  using (
    public.is_team_member(team_id)
    or exists (
      select 1
      from public.challenges c
      where c.id = challenge_id
        and public.is_team_member(c.team_id)
    )
  );

-- Escritura solo por RPC.
revoke all on public.team_invitations      from anon, authenticated;
revoke all on public.challenge_invitations from anon, authenticated;
grant select on public.team_invitations      to authenticated;
grant select on public.challenge_invitations to authenticated;
grant all on public.team_invitations         to service_role;
grant all on public.challenge_invitations    to service_role;

-- ---------- Plantel visible ----------
-- Devuelve solo datos de fútbol. Si quien consulta es del equipo, también
-- puede ver a los jugadores que salieron; el resto ve únicamente activos.
create or replace function public.team_roster(p_team_id uuid)
returns table (
  profile_id     uuid,
  full_name      text,
  avatar_url     text,
  member_role    public.team_member_role,
  status         public.team_member_status,
  jersey_number  smallint,
  formation_slot smallint,
  joined_at      timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    m.profile_id,
    coalesce(p.full_name, 'Jugador'),
    p.avatar_url,
    m.member_role,
    m.status,
    m.jersey_number,
    m.formation_slot,
    m.joined_at
  from public.team_members m
  join public.profiles p on p.id = m.profile_id
  where m.team_id = p_team_id
    and (m.status = 'active' or public.is_team_member(p_team_id))
  order by m.joined_at;
$$;

-- ---------- Invitaciones a equipos ----------

-- Busca jugadores por nombre para invitar a un equipo.
create or replace function public.search_invitable_players(
  p_team_id uuid,
  p_query   text
)
returns table (
  profile_id uuid,
  full_name  text,
  avatar_url text,
  city_name  text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_query text := trim(coalesce(p_query, ''));
begin
  if not public.is_team_captain(p_team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  if char_length(v_query) < 2 then
    return;
  end if;

  return query
  select
    p.id,
    p.full_name,
    p.avatar_url,
    c.name
  from public.profiles p
  left join public.cities c on c.id = p.city_id
  where p.id <> (select auth.uid())
    and position(lower(v_query) in lower(p.full_name)) > 0
    and not exists (
      select 1
      from public.team_members m
      where m.team_id = p_team_id
        and m.profile_id = p.id
        and m.status = 'active'
    )
    and not exists (
      select 1
      from public.team_invitations i
      where i.team_id = p_team_id
        and i.profile_id = p.id
        and i.status = 'pending'
    )
  order by p.full_name
  limit 10;
end;
$$;

-- Invitaciones enviadas por el capitán (para poder cancelarlas).
create or replace function public.list_sent_team_invitations(p_team_id uuid)
returns table (
  id         uuid,
  profile_id uuid,
  full_name  text,
  avatar_url text,
  message    text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_team_captain(p_team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  return query
  select
    i.id,
    i.profile_id,
    coalesce(p.full_name, 'Jugador'),
    p.avatar_url,
    i.message,
    i.created_at
  from public.team_invitations i
  join public.profiles p on p.id = i.profile_id
  where i.team_id = p_team_id
    and i.status = 'pending'
  order by i.created_at desc;
end;
$$;

create or replace function public.invite_player_to_team(
  p_team_id    uuid,
  p_profile_id uuid,
  p_message    text default null
)
returns public.team_invitations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.team_invitations;
begin
  if not public.is_team_captain(p_team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if p_profile_id = (select auth.uid()) then
    raise exception 'No podés invitarte a vos mismo' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.teams where id = p_team_id and status = 'active'
  ) then
    raise exception 'El equipo no está activo' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.profiles where id = p_profile_id
  ) then
    raise exception 'Jugador inexistente' using errcode = 'P0002';
  end if;
  if exists (
    select 1
    from public.team_members
    where team_id = p_team_id
      and profile_id = p_profile_id
      and status = 'active'
  ) then
    raise exception 'Ya es parte del equipo' using errcode = 'P0001';
  end if;
  if exists (
    select 1
    from public.team_invitations
    where team_id = p_team_id
      and profile_id = p_profile_id
      and status = 'pending'
  ) then
    raise exception 'Ya invitaste a ese jugador' using errcode = 'P0001';
  end if;

  insert into public.team_invitations (team_id, profile_id, invited_by, message)
  values (p_team_id, p_profile_id, (select auth.uid()), nullif(trim(p_message), ''))
  returning * into v_invite;

  return v_invite;
exception
  when unique_violation then
    raise exception 'Ya invitaste a ese jugador' using errcode = 'P0001';
end;
$$;

create or replace function public.respond_team_invitation(
  p_invitation_id uuid,
  p_accept        boolean
)
returns public.teams
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.team_invitations;
  v_team   public.teams;
begin
  select * into v_invite
  from public.team_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'Invitación inexistente' using errcode = 'P0002';
  end if;
  if v_invite.profile_id <> (select auth.uid()) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'La invitación ya fue resuelta' using errcode = 'P0001';
  end if;

  if not p_accept then
    update public.team_invitations
    set status = 'declined', responded_at = now()
    where id = p_invitation_id;
    return null;
  end if;

  select * into v_team
  from public.teams
  where id = v_invite.team_id and status = 'active';

  if not found then
    raise exception 'El equipo no está activo' using errcode = 'P0001';
  end if;

  insert into public.team_members (team_id, profile_id, member_role, status)
  values (v_invite.team_id, v_invite.profile_id, 'player', 'active')
  on conflict (team_id, profile_id) do update
  set status = 'active',
      member_role = case
        when team_members.member_role = 'captain'
         and exists (
           select 1
           from public.team_members x
           where x.team_id = v_invite.team_id
             and x.profile_id <> v_invite.profile_id
             and x.member_role = 'captain'
             and x.status = 'active'
         )
        then 'player'::public.team_member_role
        else team_members.member_role
      end;

  update public.team_invitations
  set status = 'accepted', responded_at = now()
  where id = p_invitation_id;

  return v_team;
end;
$$;

create or replace function public.cancel_team_invitation(p_invitation_id uuid)
returns public.team_invitations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.team_invitations;
begin
  select * into v_invite
  from public.team_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'Invitación inexistente' using errcode = 'P0002';
  end if;
  if not public.is_team_captain(v_invite.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'La invitación ya fue resuelta' using errcode = 'P0001';
  end if;

  update public.team_invitations
  set status = 'cancelled', responded_at = now()
  where id = p_invitation_id
  returning * into v_invite;

  return v_invite;
end;
$$;

-- ---------- Invitaciones a desafíos ----------

-- Busca equipos del mismo formato para invitar a un desafío.
create or replace function public.search_invitable_teams(
  p_challenge_id uuid,
  p_query        text
)
returns table (
  team_id      uuid,
  name         text,
  description  text,
  logo_url     text,
  format       public.football_format,
  city_name    text,
  member_count integer,
  captain_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_challenge public.challenges;
  v_query     text := trim(coalesce(p_query, ''));
begin
  select * into v_challenge
  from public.challenges
  where id = p_challenge_id;

  if not found then
    raise exception 'Desafío inexistente' using errcode = 'P0002';
  end if;
  if not public.is_team_captain(v_challenge.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if char_length(v_query) < 2 then
    return;
  end if;

  return query
  select
    t.id,
    t.name,
    t.description,
    t.logo_url,
    t.format,
    c.name,
    (
      select count(*)::integer
      from public.team_members m
      where m.team_id = t.id and m.status = 'active'
    ),
    (
      select p.full_name
      from public.team_members m
      join public.profiles p on p.id = m.profile_id
      where m.team_id = t.id
        and m.member_role = 'captain'
        and m.status = 'active'
      limit 1
    )
  from public.teams t
  join public.cities c on c.id = t.city_id
  where t.status = 'active'
    and t.id <> v_challenge.team_id
    and t.format = (
      select format from public.teams where id = v_challenge.team_id
    )
    and position(lower(v_query) in lower(t.name)) > 0
    and exists (
      select 1
      from public.team_members m
      where m.team_id = t.id
        and m.member_role = 'captain'
        and m.status = 'active'
    )
    and not exists (
      select 1
      from public.challenge_applications a
      where a.challenge_id = p_challenge_id and a.team_id = t.id
    )
    and not exists (
      select 1
      from public.challenge_invitations i
      where i.challenge_id = p_challenge_id
        and i.team_id = t.id
        and i.status = 'pending'
    )
  order by t.name
  limit 10;
end;
$$;

create or replace function public.invite_team_to_challenge(
  p_challenge_id uuid,
  p_team_id      uuid,
  p_message      text default null
)
returns public.challenge_invitations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_challenge public.challenges;
  v_team      public.teams;
  v_invite    public.challenge_invitations;
begin
  select * into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'Desafío inexistente' using errcode = 'P0002';
  end if;
  if not public.is_team_captain(v_challenge.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_challenge.status not in ('open', 'negotiating') then
    raise exception 'El desafío no está abierto' using errcode = 'P0001';
  end if;
  if v_challenge.expires_at is not null and v_challenge.expires_at < now() then
    raise exception 'El desafío está vencido' using errcode = 'P0001';
  end if;

  select * into v_team
  from public.teams
  where id = p_team_id and status = 'active';

  if not found then
    raise exception 'El equipo no está activo' using errcode = 'P0001';
  end if;
  if v_team.id = v_challenge.team_id then
    raise exception 'No podés invitar a tu propio equipo' using errcode = 'P0001';
  end if;
  if v_team.format <> (
    select format from public.teams where id = v_challenge.team_id
  ) then
    raise exception 'Los formatos de los equipos no coinciden' using errcode = 'P0001';
  end if;
  if not exists (
    select 1
    from public.team_members
    where team_id = p_team_id
      and member_role = 'captain'
      and status = 'active'
  ) then
    raise exception 'El equipo no tiene capitán activo' using errcode = 'P0001';
  end if;
  if exists (
    select 1
    from public.challenge_applications
    where challenge_id = p_challenge_id and team_id = p_team_id
  ) then
    raise exception 'Ese equipo ya se postuló al desafío' using errcode = 'P0001';
  end if;
  if exists (
    select 1
    from public.challenge_invitations
    where challenge_id = p_challenge_id
      and team_id = p_team_id
      and status = 'pending'
  ) then
    raise exception 'Ya invitaste a ese equipo' using errcode = 'P0001';
  end if;

  insert into public.challenge_invitations (
    challenge_id, team_id, invited_by, message
  )
  values (
    p_challenge_id, p_team_id, (select auth.uid()), nullif(trim(p_message), '')
  )
  returning * into v_invite;

  return v_invite;
exception
  when unique_violation then
    raise exception 'Ya invitaste a ese equipo' using errcode = 'P0001';
end;
$$;

create or replace function public.respond_challenge_invitation(
  p_invitation_id uuid,
  p_accept        boolean
)
returns public.challenge_applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite    public.challenge_invitations;
  v_challenge public.challenges;
  v_app       public.challenge_applications;
begin
  select * into v_invite
  from public.challenge_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'Invitación inexistente' using errcode = 'P0002';
  end if;
  if not public.is_team_captain(v_invite.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'La invitación ya fue resuelta' using errcode = 'P0001';
  end if;

  if not p_accept then
    update public.challenge_invitations
    set status = 'declined', responded_at = now()
    where id = p_invitation_id;
    return null;
  end if;

  select * into v_challenge
  from public.challenges
  where id = v_invite.challenge_id
  for update;

  if not found then
    raise exception 'Desafío inexistente' using errcode = 'P0002';
  end if;
  if v_challenge.status not in ('open', 'negotiating') then
    raise exception 'El desafío no está abierto' using errcode = 'P0001';
  end if;
  if v_challenge.expires_at is not null and v_challenge.expires_at < now() then
    raise exception 'El desafío está vencido' using errcode = 'P0001';
  end if;

  -- Si ya se postuló por su cuenta, la invitación queda saldada.
  select * into v_app
  from public.challenge_applications
  where challenge_id = v_invite.challenge_id
    and team_id = v_invite.team_id;

  if found then
    update public.challenge_invitations
    set status = 'accepted', responded_at = now()
    where id = p_invitation_id;
    return v_app;
  end if;

  v_app := public.apply_to_challenge(
    v_invite.challenge_id,
    v_invite.team_id,
    v_invite.message
  );

  update public.challenge_invitations
  set status = 'accepted', responded_at = now()
  where id = p_invitation_id;

  return v_app;
end;
$$;

create or replace function public.cancel_challenge_invitation(p_invitation_id uuid)
returns public.challenge_invitations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite    public.challenge_invitations;
  v_challenge public.challenges;
begin
  select * into v_invite
  from public.challenge_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'Invitación inexistente' using errcode = 'P0002';
  end if;

  select * into v_challenge
  from public.challenges
  where id = v_invite.challenge_id;

  if not found then
    raise exception 'Desafío inexistente' using errcode = 'P0002';
  end if;
  if not public.is_team_captain(v_challenge.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'La invitación ya fue resuelta' using errcode = 'P0001';
  end if;

  update public.challenge_invitations
  set status = 'cancelled', responded_at = now()
  where id = p_invitation_id
  returning * into v_invite;

  return v_invite;
end;
$$;

-- ---------- Permisos ----------
revoke execute on function public.team_roster(uuid) from public, anon;
revoke execute on function public.search_invitable_players(uuid, text) from public, anon;
revoke execute on function public.list_sent_team_invitations(uuid) from public, anon;
revoke execute on function public.invite_player_to_team(uuid, uuid, text) from public, anon;
revoke execute on function public.respond_team_invitation(uuid, boolean) from public, anon;
revoke execute on function public.cancel_team_invitation(uuid) from public, anon;
revoke execute on function public.search_invitable_teams(uuid, text) from public, anon;
revoke execute on function public.invite_team_to_challenge(uuid, uuid, text) from public, anon;
revoke execute on function public.respond_challenge_invitation(uuid, boolean) from public, anon;
revoke execute on function public.cancel_challenge_invitation(uuid) from public, anon;

grant execute on function public.team_roster(uuid) to authenticated, service_role;
grant execute on function public.search_invitable_players(uuid, text) to authenticated, service_role;
grant execute on function public.list_sent_team_invitations(uuid) to authenticated, service_role;
grant execute on function public.invite_player_to_team(uuid, uuid, text) to authenticated, service_role;
grant execute on function public.respond_team_invitation(uuid, boolean) to authenticated, service_role;
grant execute on function public.cancel_team_invitation(uuid) to authenticated, service_role;
grant execute on function public.search_invitable_teams(uuid, text) to authenticated, service_role;
grant execute on function public.invite_team_to_challenge(uuid, uuid, text) to authenticated, service_role;
grant execute on function public.respond_challenge_invitation(uuid, boolean) to authenticated, service_role;
grant execute on function public.cancel_challenge_invitation(uuid) to authenticated, service_role;
