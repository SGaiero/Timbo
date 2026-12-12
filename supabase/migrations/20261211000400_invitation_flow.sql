-- ============================================================
-- Timbo · 0014 · Invitaciones más claras y cierre automático
-- ============================================================
-- 1. La búsqueda de rivales/jugadores ya no esconde a quien ya
--    invitaste: lo devuelve marcado para mostrarlo en la lista.
-- 2. Si el rival aceptó la invitación, vincular la cancha cierra
--    el partido sin un paso extra de "aceptar postulación".
-- 3. Aceptar la invitación cuando ya hay cancha cierra el partido.

-- ---------- Búsquedas con estado de invitación ----------
drop function if exists public.search_invitable_teams(uuid, text);

create function public.search_invitable_teams(
  p_challenge_id uuid,
  p_query        text
)
returns table (
  team_id                uuid,
  name                   text,
  description            text,
  logo_url               text,
  format                 public.football_format,
  city_name              text,
  member_count           integer,
  captain_name           text,
  has_pending_invitation boolean,
  has_application        boolean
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
    ),
    exists (
      select 1
      from public.challenge_invitations i
      where i.challenge_id = p_challenge_id
        and i.team_id = t.id
        and i.status = 'pending'
    ),
    exists (
      select 1
      from public.challenge_applications a
      where a.challenge_id = p_challenge_id
        and a.team_id = t.id
    )
  from public.teams t
  join public.cities c on c.id = t.city_id
  where t.status = 'active'
    and t.id <> v_challenge.team_id
    and t.format = (
      select challenge_team.format
      from public.teams challenge_team
      where challenge_team.id = v_challenge.team_id
    )
    and position(lower(v_query) in lower(t.name)) > 0
    and exists (
      select 1
      from public.team_members m
      where m.team_id = t.id
        and m.member_role = 'captain'
        and m.status = 'active'
    )
  order by t.name
  limit 10;
end;
$$;

drop function if exists public.search_invitable_players(uuid, text);

create function public.search_invitable_players(
  p_team_id uuid,
  p_query   text
)
returns table (
  profile_id             uuid,
  full_name              text,
  avatar_url             text,
  city_name              text,
  has_pending_invitation boolean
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
    c.name,
    exists (
      select 1
      from public.team_invitations i
      where i.team_id = p_team_id
        and i.profile_id = p.id
        and i.status = 'pending'
    )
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
  order by p.full_name
  limit 10;
end;
$$;

-- ---------- Confirmación interna de postulación ----------
-- Sin control de permisos: la usan funciones que ya validaron al capitán.
create or replace function public.internal_confirm_application(
  p_application_id uuid
)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_app       public.challenge_applications;
  v_challenge public.challenges;
  v_booking   public.bookings;
  v_match     public.matches;
begin
  select * into v_app
  from public.challenge_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Postulación inexistente' using errcode = 'P0002';
  end if;
  if v_app.status <> 'pending' then
    raise exception 'La postulación ya fue resuelta' using errcode = 'P0001';
  end if;

  select * into v_challenge
  from public.challenges
  where id = v_app.challenge_id
  for update;

  if v_challenge.booking_id is null then
    raise exception 'Primero reservá la cancha y vinculala al desafío' using errcode = 'P0001';
  end if;

  select * into v_booking from public.bookings where id = v_challenge.booking_id;
  if v_booking.status not in ('pending', 'confirmed') then
    raise exception 'La reserva vinculada no está vigente' using errcode = 'P0001';
  end if;

  update public.challenge_applications
  set status = 'accepted'
  where id = p_application_id;

  update public.challenge_applications
  set status = 'rejected'
  where challenge_id = v_challenge.id
    and id <> p_application_id
    and status = 'pending';

  update public.challenges set status = 'matched' where id = v_challenge.id;

  insert into public.matches (
    challenge_id, home_team_id, away_team_id, booking_id, status
  )
  values (
    v_challenge.id,
    v_challenge.team_id,
    v_app.team_id,
    v_booking.id,
    case when v_booking.status = 'confirmed'
         then 'confirmed'::public.match_status
         else 'scheduled'::public.match_status end
  )
  returning * into v_match;

  return v_match;
end;
$$;

-- ---------- Responder postulación (usa la función interna) ----------
create or replace function public.respond_application(p_application_id uuid, p_accept boolean)
returns public.matches
language plpgsql security definer set search_path = ''
as $$
declare
  v_app       public.challenge_applications;
  v_challenge public.challenges;
begin
  select * into v_app
  from public.challenge_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Postulación inexistente' using errcode = 'P0002';
  end if;
  if v_app.status <> 'pending' then
    raise exception 'La postulación ya fue resuelta' using errcode = 'P0001';
  end if;

  select * into v_challenge
  from public.challenges
  where id = v_app.challenge_id
  for update;

  if not public.is_team_captain(v_challenge.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_challenge.status not in ('open', 'negotiating') then
    raise exception 'El desafío no está abierto' using errcode = 'P0001';
  end if;

  if not p_accept then
    update public.challenge_applications
    set status = 'rejected'
    where id = p_application_id;
    return null;
  end if;

  return public.internal_confirm_application(p_application_id);
end;
$$;

-- ---------- Vincular reserva: cierra si el rival ya aceptó ----------
create or replace function public.attach_booking_to_challenge(p_challenge_id uuid, p_booking_id uuid)
returns public.challenges
language plpgsql security definer set search_path = ''
as $$
declare
  v_challenge public.challenges;
  v_booking   public.bookings;
  v_app_id    uuid;
  v_pending   integer;
begin
  select * into v_challenge from public.challenges where id = p_challenge_id for update;
  if not found then
    raise exception 'Desafío inexistente' using errcode = 'P0002';
  end if;
  if not public.is_team_captain(v_challenge.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_challenge.status not in ('open', 'negotiating') then
    raise exception 'El desafío no está abierto' using errcode = 'P0001';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id;
  if not found then
    raise exception 'Reserva inexistente' using errcode = 'P0002';
  end if;
  if v_booking.team_id is distinct from v_challenge.team_id then
    raise exception 'La reserva no pertenece al equipo del desafío' using errcode = 'P0001';
  end if;
  if v_booking.status not in ('pending', 'confirmed') then
    raise exception 'La reserva no está vigente' using errcode = 'P0001';
  end if;
  if not (tstzrange(v_challenge.window_start, v_challenge.window_end, '[)')
          @> tstzrange(v_booking.starts_at, v_booking.ends_at, '[)')) then
    raise exception 'La reserva debe caer dentro de la franja publicada' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from public.courts c
    join public.teams t on t.id = v_challenge.team_id
    where c.id = v_booking.court_id and c.format = t.format
  ) then
    raise exception 'El formato de la cancha no coincide con el del equipo' using errcode = 'P0001';
  end if;

  update public.challenges
  set booking_id = p_booking_id
  where id = p_challenge_id
  returning * into v_challenge;

  -- Si hay una sola postulación pendiente y vino de una invitación aceptada,
  -- el partido queda cerrado sin otro paso.
  select count(*) into v_pending
  from public.challenge_applications
  where challenge_id = p_challenge_id and status = 'pending';

  if v_pending = 1 then
    select a.id into v_app_id
    from public.challenge_applications a
    where a.challenge_id = p_challenge_id
      and a.status = 'pending'
      and exists (
        select 1
        from public.challenge_invitations i
        where i.challenge_id = a.challenge_id
          and i.team_id = a.team_id
          and i.status = 'accepted'
      );

    if v_app_id is not null then
      begin
        perform public.internal_confirm_application(v_app_id);
        select * into v_challenge from public.challenges where id = p_challenge_id;
      exception
        when others then
          null; -- la reserva queda vinculada; se puede confirmar a mano
      end;
    end if;
  end if;

  return v_challenge;
exception
  when unique_violation then
    raise exception 'Esa reserva ya está vinculada a otro desafío' using errcode = 'P0001';
end;
$$;

-- ---------- Aceptar invitación: cierra si ya hay cancha ----------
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
  v_pending   integer;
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

  if not found then
    v_app := public.apply_to_challenge(
      v_invite.challenge_id,
      v_invite.team_id,
      v_invite.message
    );
  end if;

  update public.challenge_invitations
  set status = 'accepted', responded_at = now()
  where id = p_invitation_id;

  -- Si el local ya vinculó la cancha y no hay otro postulante, cerramos.
  if v_challenge.booking_id is not null then
    select count(*) into v_pending
    from public.challenge_applications
    where challenge_id = v_invite.challenge_id and status = 'pending';

    if v_pending = 1 then
      begin
        perform public.internal_confirm_application(v_app.id);
        select * into v_app
        from public.challenge_applications
        where id = v_app.id;
      exception
        when others then
          null;
      end;
    end if;
  end if;

  return v_app;
end;
$$;

-- ---------- Permisos ----------
revoke execute on function public.search_invitable_teams(uuid, text) from public, anon;
revoke execute on function public.search_invitable_players(uuid, text) from public, anon;
revoke execute on function public.internal_confirm_application(uuid) from public, anon, authenticated;
revoke execute on function public.respond_application(uuid, boolean) from public, anon;
revoke execute on function public.attach_booking_to_challenge(uuid, uuid) from public, anon;
revoke execute on function public.respond_challenge_invitation(uuid, boolean) from public, anon;

grant execute on function public.search_invitable_teams(uuid, text) to authenticated, service_role;
grant execute on function public.search_invitable_players(uuid, text) to authenticated, service_role;
grant execute on function public.respond_application(uuid, boolean) to authenticated, service_role;
grant execute on function public.attach_booking_to_challenge(uuid, uuid) to authenticated, service_role;
grant execute on function public.respond_challenge_invitation(uuid, boolean) to authenticated, service_role;
