-- ============================================================
-- Timbo · 0005 · Ciclo de vida de reservas
-- ============================================================
-- Cierra la reserva después de jugada y hace cumplir la política de
-- cancelación que cada complejo configura en `venues.cancellation_hours`.

-- ---------- Cancelación con ventana ----------
create or replace function public.cancel_booking(
  p_booking_id uuid,
  p_reason     text default null
)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid                uuid := auth.uid();
  v_booking            public.bookings;
  v_cancellation_hours integer;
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

  -- El staff puede cancelar siempre. Jugador/capitán respeta la ventana,
  -- pero un hold pendiente (sin confirmar) se libera en cualquier momento.
  if v_booking.status = 'confirmed'
     and not public.is_court_staff(v_booking.court_id)
  then
    select v.cancellation_hours into v_cancellation_hours
    from public.courts c
    join public.venues v on v.id = c.venue_id
    where c.id = v_booking.court_id;

    if coalesce(v_cancellation_hours, 0) > 0
       and v_booking.starts_at - now() < make_interval(hours => v_cancellation_hours)
    then
      raise exception 'La reserva está fuera del plazo de cancelación' using errcode = 'P0001';
    end if;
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

-- ---------- Cierre operativo del turno ----------
create or replace function public.set_booking_outcome(
  p_booking_id uuid,
  p_status     public.booking_status
)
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

  if v_booking.status <> 'confirmed' then
    raise exception 'Solo se pueden cerrar reservas confirmadas' using errcode = 'P0001';
  end if;

  if p_status not in ('completed', 'no_show') then
    raise exception 'Resultado inválido' using errcode = 'P0001';
  end if;

  update public.bookings
  set status = p_status
  where id = p_booking_id
  returning * into v_booking;

  update public.matches
  set status = case
    when p_status = 'completed' then 'played'::public.match_status
    else 'cancelled'::public.match_status
  end
  where booking_id = p_booking_id
    and status in ('scheduled', 'confirmed');

  return v_booking;
end;
$$;

-- ---------- Cierre automático ----------
-- Si el staff no lo marcó, un turno confirmado que terminó hace más de 24 h
-- se asume jugado. El staff todavía puede corregirlo a `no_show`.
create or replace function public.auto_complete_bookings()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.matches m
  set status = 'played'
  from public.bookings b
  where m.booking_id = b.id
    and m.status in ('scheduled', 'confirmed')
    and b.status = 'confirmed'
    and b.ends_at < now() - interval '24 hours';

  update public.bookings
  set status = 'completed'
  where status = 'confirmed'
    and ends_at < now() - interval '24 hours';

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ---------- Permisos ----------
revoke execute on function public.set_booking_outcome(uuid, public.booking_status) from public, anon;
grant execute on function public.set_booking_outcome(uuid, public.booking_status) to authenticated, service_role;

revoke execute on function public.auto_complete_bookings() from public, anon, authenticated;
grant execute on function public.auto_complete_bookings() to service_role;

grant execute on function public.cancel_booking(uuid, text) to authenticated, service_role;

-- ---------- Job diario ----------
do $$
begin
  if exists (select 1 from cron.job where jobname = 'timbo-auto-complete') then
    perform cron.unschedule('timbo-auto-complete');
  end if;

  perform cron.schedule(
    'timbo-auto-complete',
    '15 7 * * *',
    'select public.auto_complete_bookings();'
  );
end;
$$;
