-- ============================================================
-- Timbo · 0003 · RPCs transaccionales (casos de uso)
-- ============================================================

-- ---------- Equipos ----------
create or replace function public.create_team(
  p_name        text,
  p_format      public.football_format,
  p_city_id     bigint,
  p_description text default null
)
returns public.teams
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_slug text;
  v_team public.teams;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;

  v_slug := trim(both '-' from lower(regexp_replace(p_name, '[^a-zA-Z0-9]+', '-', 'g')));
  v_slug := coalesce(nullif(v_slug, ''), 'equipo') || '-' ||
            substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  insert into public.teams (name, slug, format, city_id, description, created_by)
  values (trim(p_name), v_slug, p_format, p_city_id, p_description, v_uid)
  returning * into v_team;

  insert into public.team_members (team_id, profile_id, member_role)
  values (v_team.id, v_uid, 'captain');

  return v_team;
end;
$$;

create or replace function public.join_team(p_token text)
returns public.teams
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_invite public.team_invites;
  v_uses   integer;
  v_team   public.teams;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;

  select * into v_invite
  from public.team_invites
  where token = p_token
  for update;

  if not found then
    raise exception 'Invitación inexistente' using errcode = 'P0002';
  end if;
  if v_invite.revoked_at is not null then
    raise exception 'La invitación fue revocada' using errcode = 'P0001';
  end if;
  if v_invite.expires_at is not null and v_invite.expires_at < now() then
    raise exception 'La invitación está vencida' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.teams
    where id = v_invite.team_id and status = 'active'
  ) then
    raise exception 'El equipo no está activo' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.team_members
    where team_id = v_invite.team_id and profile_id = v_uid and status = 'active'
  ) then
    select count(*) into v_uses
    from public.team_invite_uses
    where invite_id = v_invite.id;

    if v_invite.max_uses is not null and v_uses >= v_invite.max_uses then
      raise exception 'La invitación alcanzó su límite de usos' using errcode = 'P0001';
    end if;

    insert into public.team_members (team_id, profile_id)
    values (v_invite.team_id, v_uid)
    on conflict (team_id, profile_id) do update
    set status = 'active',
        member_role = case
          when team_members.member_role = 'captain'
           and exists (
             select 1 from public.team_members x
             where x.team_id = v_invite.team_id
               and x.profile_id <> v_uid
               and x.member_role = 'captain'
               and x.status = 'active'
           )
          then 'player'::public.team_member_role
          else team_members.member_role
        end;

    insert into public.team_invite_uses (invite_id, profile_id)
    values (v_invite.id, v_uid)
    on conflict do nothing;
  end if;

  select * into v_team from public.teams where id = v_invite.team_id;
  return v_team;
end;
$$;

create or replace function public.leave_team(p_team_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not public.is_team_member(p_team_id) then
    raise exception 'No pertenecés al equipo' using errcode = '42501';
  end if;

  if public.is_team_captain(p_team_id)
     and (select count(*) from public.team_members
          where team_id = p_team_id and status = 'active') > 1 then
    raise exception 'Transferí la capitanía antes de salir del equipo' using errcode = 'P0001';
  end if;

  update public.team_members
  set status = 'left'
  where team_id = p_team_id and profile_id = v_uid;
end;
$$;

-- ---------- Complejos ----------
create or replace function public.create_venue(
  p_name        text,
  p_address     text,
  p_city_id     bigint,
  p_phone       text default null,
  p_description text default null,
  p_lat         double precision default null,
  p_lng         double precision default null
)
returns public.venues
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_slug  text;
  v_venue public.venues;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;

  v_slug := trim(both '-' from lower(regexp_replace(p_name, '[^a-zA-Z0-9]+', '-', 'g')));
  v_slug := coalesce(nullif(v_slug, ''), 'complejo') || '-' ||
            substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  insert into public.venues (name, slug, description, address, city_id, lat, lng, phone)
  values (trim(p_name), v_slug, p_description, p_address, p_city_id, p_lat, p_lng, p_phone)
  returning * into v_venue;

  insert into public.venue_staff (venue_id, profile_id, staff_role)
  values (v_venue.id, v_uid, 'owner');

  return v_venue;
end;
$$;

-- ---------- Precio ----------
create or replace function public.court_price_for(p_court_id uuid, p_start timestamptz)
returns numeric
language sql stable security invoker set search_path = ''
as $$
  select r.price_per_hour
  from public.court_rates r
  join public.courts c on c.id = r.court_id
  join public.venues v on v.id = c.venue_id
  where r.court_id = p_court_id
    and (
      r.weekday is null
      or r.weekday = extract(dow from (p_start at time zone v.timezone))::smallint
    )
    and (p_start at time zone v.timezone)::time >= r.starts_at
    and (p_start at time zone v.timezone)::time <  r.ends_at
  order by r.weekday nulls last
  limit 1;
$$;

-- ---------- Disponibilidad ----------
-- SECURITY DEFINER: necesita ver reservas de todos para no ofrecer un turno ocupado.
create or replace function public.available_slots(p_court_id uuid, p_date date)
returns table (slot_start timestamptz, slot_end timestamptz, price numeric)
language sql stable security definer set search_path = ''
as $$
  with tz as (
    select v.timezone
    from public.courts c
    join public.venues v on v.id = c.venue_id
    where c.id = p_court_id
      and c.is_active
      and v.status = 'active'
  ),
  slots as (
    select
      gs as s,
      gs + make_interval(mins => a.slot_minutes) as e,
      a.slot_minutes
    from public.court_availability a
    cross join tz
    cross join lateral generate_series(
      (p_date + a.opens_at) at time zone tz.timezone,
      ((p_date + a.closes_at) at time zone tz.timezone) - make_interval(mins => a.slot_minutes),
      make_interval(mins => a.slot_minutes)
    ) as gs
    where a.court_id = p_court_id
      and a.weekday = extract(dow from p_date)::smallint
  )
  select
    s,
    e,
    public.court_price_for(p_court_id, s) * (slot_minutes / 60.0)
  from slots
  where s > now()
    and not exists (
      select 1 from public.bookings b
      where b.court_id = p_court_id
        and b.status in ('pending', 'confirmed')
        and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(s, e, '[)')
    )
    and not exists (
      select 1 from public.court_blackouts bl
      where bl.court_id = p_court_id
        and tstzrange(bl.starts_at, bl.ends_at, '[)') && tstzrange(s, e, '[)')
    )
  order by s;
$$;

-- ---------- Reservas ----------
create or replace function public.create_booking(
  p_court_id  uuid,
  p_starts_at timestamptz,
  p_ends_at   timestamptz,
  p_team_id   uuid default null,
  p_notes     text default null
)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_court       public.courts;
  v_venue       public.venues;
  v_local_start timestamp;
  v_local_end   timestamp;
  v_end_time    time;
  v_rate        numeric(12,2);
  v_total       numeric(12,2);
  v_status      public.booking_status;
  v_booking     public.bookings;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;
  if p_ends_at <= p_starts_at then
    raise exception 'Rango horario inválido' using errcode = 'P0001';
  end if;

  -- Serializa reservas de la misma cancha (la EXCLUDE sigue siendo la garantía final)
  select c.* into v_court
  from public.courts c
  where c.id = p_court_id and c.is_active
  for update;
  if not found then
    raise exception 'Cancha inexistente o inactiva' using errcode = 'P0002';
  end if;

  select v.* into v_venue from public.venues v where v.id = v_court.venue_id;
  if v_venue.status <> 'active' then
    raise exception 'El complejo no está disponible' using errcode = 'P0001';
  end if;

  if p_team_id is not null and not public.is_team_captain(p_team_id) then
    raise exception 'Solo el capitán puede reservar para el equipo' using errcode = '42501';
  end if;

  v_local_start := p_starts_at at time zone v_venue.timezone;
  v_local_end   := p_ends_at   at time zone v_venue.timezone;

  -- Permitimos terminar exactamente a las 00:00 del día siguiente
  if v_local_start::date <> v_local_end::date
     and not (v_local_end::time = time '00:00'
              and v_local_end::date = v_local_start::date + 1) then
    raise exception 'La reserva debe estar dentro del mismo día' using errcode = 'P0001';
  end if;

  v_end_time := case when v_local_end::time = time '00:00' then time '24:00'
                     else v_local_end::time end;

  if not exists (
    select 1 from public.court_availability a
    where a.court_id = v_court.id
      and a.weekday = extract(dow from v_local_start)::smallint
      and v_local_start::time >= a.opens_at
      and v_end_time <= a.closes_at
      and mod(extract(epoch from (v_local_start::time - a.opens_at)), a.slot_minutes * 60) = 0
      and mod(extract(epoch from (p_ends_at - p_starts_at)), a.slot_minutes * 60) = 0
  ) then
    raise exception 'El horario no está dentro de la grilla de la cancha' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.court_blackouts bl
    where bl.court_id = v_court.id
      and tstzrange(bl.starts_at, bl.ends_at, '[)') && tstzrange(p_starts_at, p_ends_at, '[)')
  ) then
    raise exception 'La cancha está bloqueada en ese horario' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.bookings b
    where b.court_id = v_court.id
      and b.status in ('pending', 'confirmed')
      and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts_at, p_ends_at, '[)')
  ) then
    raise exception 'Ese horario ya está reservado' using errcode = 'P0001';
  end if;

  v_rate := public.court_price_for(v_court.id, p_starts_at);
  if v_rate is null then
    raise exception 'La cancha no tiene tarifa configurada para ese horario' using errcode = 'P0001';
  end if;
  v_total := round(v_rate * extract(epoch from (p_ends_at - p_starts_at)) / 3600.0, 2);

  v_status := case when v_venue.auto_confirm
                   then 'confirmed'::public.booking_status
                   else 'pending'::public.booking_status end;

  insert into public.bookings (
    court_id, profile_id, team_id, starts_at, ends_at, status,
    price_total, notes, hold_expires_at, confirmed_at
  )
  values (
    v_court.id, v_uid, p_team_id, p_starts_at, p_ends_at, v_status,
    v_total, p_notes,
    case when v_status = 'pending' then now() + interval '15 minutes' end,
    case when v_status = 'confirmed' then now() end
  )
  returning * into v_booking;

  return v_booking;
exception
  when exclusion_violation then
    raise exception 'Ese horario ya está reservado' using errcode = 'P0001';
end;
$$;

create or replace function public.confirm_booking(p_booking_id uuid)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_booking public.bookings;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Reserva inexistente' using errcode = 'P0002';
  end if;
  if not public.is_court_staff(v_booking.court_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_booking.status <> 'pending' then
    raise exception 'La reserva no está pendiente' using errcode = 'P0001';
  end if;

  update public.bookings
  set status = 'confirmed', confirmed_at = now(), hold_expires_at = null
  where id = p_booking_id
  returning * into v_booking;

  update public.matches
  set status = 'confirmed'
  where booking_id = p_booking_id and status = 'scheduled';

  return v_booking;
end;
$$;

create or replace function public.cancel_booking(p_booking_id uuid, p_reason text default null)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_booking public.bookings;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Reserva inexistente' using errcode = 'P0002';
  end if;
  if v_booking.status not in ('pending', 'confirmed') then
    raise exception 'La reserva no se puede cancelar en su estado actual' using errcode = 'P0001';
  end if;

  if not (
    v_booking.profile_id = v_uid
    or (v_booking.team_id is not null and public.is_team_captain(v_booking.team_id))
    or public.is_court_staff(v_booking.court_id)
  ) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  update public.challenges c
  set status = 'cancelled'
  where c.booking_id = p_booking_id
    and c.status in ('open', 'negotiating', 'matched');

  update public.matches
  set status = 'cancelled'
  where booking_id = p_booking_id and status in ('scheduled', 'confirmed');

  update public.bookings
  set status = 'cancelled',
      cancelled_at = now(),
      cancelled_by = v_uid,
      cancellation_reason = p_reason,
      hold_expires_at = null
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

-- ---------- Matchmaking ----------
create or replace function public.attach_booking_to_challenge(p_challenge_id uuid, p_booking_id uuid)
returns public.challenges
language plpgsql security definer set search_path = ''
as $$
declare
  v_challenge public.challenges;
  v_booking   public.bookings;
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

  return v_challenge;
exception
  when unique_violation then
    raise exception 'Esa reserva ya está vinculada a otro desafío' using errcode = 'P0001';
end;
$$;

create or replace function public.apply_to_challenge(
  p_challenge_id uuid,
  p_team_id      uuid,
  p_message      text default null
)
returns public.challenge_applications
language plpgsql security definer set search_path = ''
as $$
declare
  v_challenge public.challenges;
  v_app       public.challenge_applications;
begin
  select * into v_challenge from public.challenges where id = p_challenge_id for update;
  if not found then
    raise exception 'Desafío inexistente' using errcode = 'P0002';
  end if;
  if v_challenge.status not in ('open', 'negotiating') then
    raise exception 'El desafío no está abierto' using errcode = 'P0001';
  end if;
  if v_challenge.expires_at is not null and v_challenge.expires_at < now() then
    raise exception 'El desafío está vencido' using errcode = 'P0001';
  end if;
  if not public.is_team_captain(p_team_id) then
    raise exception 'Solo el capitán puede postular al equipo' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.teams where id = p_team_id and status = 'active'
  ) then
    raise exception 'El equipo no está activo' using errcode = 'P0001';
  end if;
  if p_team_id = v_challenge.team_id then
    raise exception 'No podés postularte a tu propio desafío' using errcode = 'P0001';
  end if;
  if (select format from public.teams where id = p_team_id)
     <> (select format from public.teams where id = v_challenge.team_id) then
    raise exception 'Los formatos de los equipos no coinciden' using errcode = 'P0001';
  end if;

  insert into public.challenge_applications (challenge_id, team_id, applied_by, message)
  values (p_challenge_id, p_team_id, auth.uid(), p_message)
  returning * into v_app;

  return v_app;
exception
  when unique_violation then
    raise exception 'El equipo ya se postuló a este desafío' using errcode = 'P0001';
end;
$$;

create or replace function public.respond_application(p_application_id uuid, p_accept boolean)
returns public.matches
language plpgsql security definer set search_path = ''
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

  select * into v_challenge from public.challenges where id = v_app.challenge_id for update;
  if not public.is_team_captain(v_challenge.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_challenge.status not in ('open', 'negotiating') then
    raise exception 'El desafío no está abierto' using errcode = 'P0001';
  end if;

  if not p_accept then
    update public.challenge_applications set status = 'rejected' where id = p_application_id;
    return null;
  end if;

  if v_challenge.booking_id is null then
    raise exception 'Primero reservá la cancha y vinculala al desafío' using errcode = 'P0001';
  end if;

  select * into v_booking from public.bookings where id = v_challenge.booking_id;
  if v_booking.status not in ('pending', 'confirmed') then
    raise exception 'La reserva vinculada no está vigente' using errcode = 'P0001';
  end if;

  update public.challenge_applications set status = 'accepted' where id = p_application_id;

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

create or replace function public.cancel_challenge(p_challenge_id uuid)
returns public.challenges
language plpgsql security definer set search_path = ''
as $$
declare
  v_challenge public.challenges;
begin
  select * into v_challenge from public.challenges where id = p_challenge_id for update;
  if not found then
    raise exception 'Desafío inexistente' using errcode = 'P0002';
  end if;
  if not public.is_team_captain(v_challenge.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if v_challenge.status not in ('open', 'negotiating') then
    raise exception 'El desafío no se puede cancelar en su estado actual' using errcode = 'P0001';
  end if;

  -- Libera el hold si todavía no fue confirmada por el complejo
  if v_challenge.booking_id is not null then
    update public.bookings
    set status = 'cancelled', cancelled_at = now(), cancelled_by = auth.uid(),
        cancellation_reason = 'Desafío cancelado', hold_expires_at = null
    where id = v_challenge.booking_id and status = 'pending';
  end if;

  update public.challenges set status = 'cancelled' where id = p_challenge_id
  returning * into v_challenge;

  return v_challenge;
end;
$$;

-- ---------- Job de expiración de holds ----------
create or replace function public.expire_pending_bookings()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
begin
  with expired as (
    update public.bookings
    set status = 'expired'
    where status = 'pending' and hold_expires_at < now()
    returning id
  )
  select count(*) into v_count from expired;

  update public.matches m
  set status = 'cancelled'
  where m.status in ('scheduled', 'confirmed')
    and exists (
      select 1 from public.bookings b
      where b.id = m.booking_id and b.status = 'expired'
    );

  update public.challenges c
  set status = 'cancelled'
  where c.status in ('open', 'negotiating', 'matched')
    and c.booking_id is not null
    and exists (
      select 1 from public.bookings b
      where b.id = c.booking_id and b.status = 'expired'
    );

  return v_count;
end;
$$;

-- ---------- Grants (los RPC nuevos nacen ejecutables por PUBLIC/anon) ----------
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
grant execute on function public.available_slots(uuid, date) to anon;
grant execute on function public.court_price_for(uuid, timestamptz) to anon;
grant execute on function public.is_court_public(uuid) to anon;
grant execute on function public.is_court_staff(uuid) to anon;
-- El job solo lo corre service_role / pg_cron
revoke execute on function public.expire_pending_bookings() from authenticated;
