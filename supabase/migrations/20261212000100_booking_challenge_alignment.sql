-- Al vincular una reserva, el desafío adopta fecha, hora y ciudad reales de la
-- cancha. Antes se exigía que la reserva cayera dentro de la franja publicada,
-- lo que impedía publicar el desafío con anticipación y reservar después (o
-- publicar primero con una franja tentativa y vincular la reserva más tarde).
create or replace function public.attach_booking_to_challenge(p_challenge_id uuid, p_booking_id uuid)
returns public.challenges
language plpgsql security definer set search_path = ''
as $$
declare
  v_challenge public.challenges;
  v_booking   public.bookings;
  v_city_id   bigint;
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

  select v.city_id
  into v_city_id
  from public.courts c
  join public.venues v on v.id = c.venue_id
  where c.id = v_booking.court_id;

  if not exists (
    select 1
    from public.courts c
    join public.teams t on t.id = v_challenge.team_id
    where c.id = v_booking.court_id and c.format = t.format
  ) then
    raise exception 'El formato de la cancha no coincide con el del equipo' using errcode = 'P0001';
  end if;

  -- La reserva manda: el desafío se reprograma al horario real del turno.
  update public.challenges
  set booking_id = p_booking_id,
      window_start = v_booking.starts_at,
      window_end = v_booking.ends_at,
      city_id = coalesce(v_city_id, city_id)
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
