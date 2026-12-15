-- ============================================================
-- Timbo · 0005 · Limpieza de postulaciones/invitaciones al cancelar partido
--              + tipos de notificaciones de matchmaking
-- ============================================================

-- 1. Ampliar los tipos permitidos en user_notifications
alter table public.user_notifications
  drop constraint if exists user_notifications_kind_check;

alter table public.user_notifications
  add constraint user_notifications_kind_check check (
    kind in (
      'booking_created',
      'booking_confirmed',
      'booking_cancelled',
      'challenge_cancelled',
      'challenge_application',
      'challenge_application_accepted',
      'challenge_application_rejected',
      'challenge_invitation',
      'challenge_invitation_accepted',
      'challenge_invitation_declined'
    )
  );

-- 2. Al cancelar un desafío, borrar sus postulaciones y cancelar invitaciones pendientes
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

  delete from public.challenge_applications
  where challenge_id = p_challenge_id;

  update public.challenge_invitations
  set status = 'cancelled', responded_at = now()
  where challenge_id = p_challenge_id
    and status = 'pending';

  update public.challenges set status = 'cancelled' where id = p_challenge_id
  returning * into v_challenge;

  return v_challenge;
end;
$$;

-- 3. Si se cancela una reserva vinculada a un desafío, también limpiar postulaciones e invitaciones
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

  delete from public.challenge_applications a
  using public.challenges c
  where a.challenge_id = c.id
    and c.booking_id = p_booking_id
    and c.status in ('open', 'negotiating', 'matched');

  update public.challenge_invitations i
  set status = 'cancelled', responded_at = now()
  from public.challenges c
  where i.challenge_id = c.id
    and c.booking_id = p_booking_id
    and c.status in ('open', 'negotiating', 'matched')
    and i.status = 'pending';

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
