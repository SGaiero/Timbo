-- ============================================================
-- Timbo · Pago dividido 50/50 directo desde Buscar partido
-- ============================================================
-- 1. Permite leer la reserva (cancha, horario, precio, payment_status)
--    cuando está vinculada a un desafío abierto o en negociación.
-- 2. RPC apply_challenge_split_payment:
--    - side = 'home': registra el 50% inicial, marca booking como 'partial'
--      y fija hold_expires_at = starts_at - 2 horas.
--    - side = 'away': registra el 50% del rival, crea el partido confirmado,
--      marca el desafío como 'matched' y confirma la reserva ('approved').
--      Si otro rival ya confirmó antes, devuelve already_matched = true
--      para que el servidor reembolse el pago duplicado.

-- ---------- 1. RLS: ver reserva de desafío abierto ----------
create or replace function public.is_open_challenge_booking(p_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.challenges c
    where c.booking_id = p_booking_id
      and c.status in ('open', 'negotiating')
  );
$$;

drop policy if exists bookings_read_open_challenge on public.bookings;
create policy bookings_read_open_challenge on public.bookings
  for select to authenticated
  using (public.is_open_challenge_booking(id));

revoke execute on function public.is_open_challenge_booking(uuid) from public, anon;
grant execute on function public.is_open_challenge_booking(uuid) to authenticated, service_role;

-- ---------- 2. Aplicar pago 50/50 desde desafío (solo service_role) ----------
create or replace function public.apply_challenge_split_payment(
  p_challenge_id  uuid,
  p_team_id       uuid,
  p_side          text,
  p_external_id   text,
  p_preference_id text,
  p_amount        numeric,
  p_raw_payload   jsonb default '{}'::jsonb
)
returns table (
  booking_id      uuid,
  match_id        uuid,
  already_matched boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_challenge   public.challenges;
  v_booking     public.bookings;
  v_match       public.matches;
  v_venue_id    uuid;
  v_paid_sides  integer;
  v_paid_total  numeric(12,2);
  v_hold_until  timestamptz;
begin
  if p_side not in ('home', 'away') then
    raise exception 'Lado de pago inválido' using errcode = 'P0001';
  end if;

  select * into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'Desafío inexistente' using errcode = 'P0002';
  end if;

  if v_challenge.booking_id is null then
    raise exception 'El desafío no tiene una reserva asociada' using errcode = 'P0001';
  end if;

  select * into v_booking
  from public.bookings
  where id = v_challenge.booking_id
  for update;

  if not found then
    raise exception 'Reserva inexistente' using errcode = 'P0002';
  end if;

  -- Idempotencia por payment_id de Mercado Pago
  if p_external_id is not null and exists (
    select 1 from public.booking_payments where external_id = p_external_id
  ) then
    select m.id into v_match.id
    from public.matches m
    where m.booking_id = v_booking.id
    limit 1;
    return query select v_booking.id, v_match.id, false;
    return;
  end if;

  select c.venue_id into v_venue_id
  from public.courts c
  where c.id = v_booking.court_id;

  if p_side = 'home' then
    if p_team_id <> v_challenge.team_id then
      raise exception 'El equipo no coincide con el local del desafío' using errcode = '42501';
    end if;

    -- Si ya pagó el local, no duplicar
    if exists (
      select 1 from public.booking_payments
      where booking_id = v_booking.id
        and team_side = 'home'
        and status = 'approved'
        and refunded_at is null
    ) then
      return query select v_booking.id, null::uuid, false;
      return;
    end if;

    insert into public.booking_payments (
      booking_id, venue_id, team_id, team_side, provider,
      external_id, preference_id, amount, currency, status, raw_payload
    )
    values (
      v_booking.id, v_venue_id, p_team_id, 'home', 'mercadopago',
      p_external_id, p_preference_id,
      coalesce(nullif(p_amount, 0), round(v_booking.price_total / 2.0, 2)),
      'ARS', 'approved', coalesce(p_raw_payload, '{}'::jsonb)
    );

    -- Mantiene la cancha reservada esperando rival hasta 2 horas antes del turno
    v_hold_until := greatest(
      now() + interval '15 minutes',
      v_booking.starts_at - interval '2 hours'
    );

    update public.bookings
    set payment_status  = 'partial',
        mp_payment_id   = coalesce(p_external_id, mp_payment_id),
        mp_preference_id = coalesce(nullif(p_preference_id, ''), mp_preference_id),
        paid_amount     = coalesce(nullif(p_amount, 0), round(v_booking.price_total / 2.0, 2)),
        hold_expires_at = v_hold_until
    where id = v_booking.id;

    return query select v_booking.id, null::uuid, false;
    return;
  end if;

  -- p_side = 'away'
  if p_team_id = v_challenge.team_id then
    raise exception 'No podés jugar contra tu propio equipo' using errcode = 'P0001';
  end if;

  -- Si el desafío ya se cerró o la reserva ya no espera rival, indicar para reembolso inmediato
  if v_challenge.status not in ('open', 'negotiating')
     or v_booking.status <> 'pending'
     or exists (
       select 1 from public.booking_payments
       where booking_id = v_booking.id
         and team_side = 'away'
         and status = 'approved'
         and refunded_at is null
     ) then
    select m.id into v_match.id
    from public.matches m
    where m.booking_id = v_booking.id
    limit 1;
    return query select v_booking.id, v_match.id, true;
    return;
  end if;

  insert into public.booking_payments (
    booking_id, venue_id, team_id, team_side, provider,
    external_id, preference_id, amount, currency, status, raw_payload
  )
  values (
    v_booking.id, v_venue_id, p_team_id, 'away', 'mercadopago',
    p_external_id, p_preference_id,
    coalesce(nullif(p_amount, 0), round(v_booking.price_total / 2.0, 2)),
    'ARS', 'approved', coalesce(p_raw_payload, '{}'::jsonb)
  );

  select count(distinct team_side), coalesce(sum(amount), 0)
    into v_paid_sides, v_paid_total
  from public.booking_payments
  where booking_id = v_booking.id
    and team_side is not null
    and status = 'approved'
    and refunded_at is null;

  -- Crear el partido (o recuperar si ya existía)
  select * into v_match
  from public.matches
  where booking_id = v_booking.id
  limit 1;

  if not found then
    insert into public.matches (
      challenge_id,
      booking_id,
      home_team_id,
      away_team_id,
      status
    )
    values (
      v_challenge.id,
      v_booking.id,
      v_challenge.team_id,
      p_team_id,
      case when v_paid_sides >= 2 then 'confirmed'::public.match_status else 'scheduled'::public.match_status end
    )
    returning * into v_match;
  elsif v_paid_sides >= 2 and v_match.status = 'scheduled' then
    update public.matches
    set status = 'confirmed'
    where id = v_match.id
    returning * into v_match;
  end if;

  update public.challenges
  set status = 'matched'
  where id = v_challenge.id;

  update public.challenge_applications
  set status = case when team_id = p_team_id then 'accepted'::public.application_status else 'rejected'::public.application_status end
  where challenge_id = v_challenge.id
    and status = 'pending';

  update public.challenge_invitations
  set status = case when team_id = p_team_id then 'accepted'::public.invitation_status else 'cancelled'::public.invitation_status end,
      responded_at = coalesce(responded_at, now())
  where challenge_id = v_challenge.id
    and status = 'pending';

  if v_paid_sides >= 2 then
    update public.bookings
    set payment_status   = 'approved',
        mp_payment_id    = coalesce(p_external_id, mp_payment_id),
        mp_preference_id = coalesce(nullif(p_preference_id, ''), mp_preference_id),
        paid_at          = coalesce(paid_at, now()),
        paid_amount      = v_paid_total,
        status           = 'confirmed'::public.booking_status,
        confirmed_at     = coalesce(confirmed_at, now()),
        hold_expires_at  = null
    where id = v_booking.id;
  else
    update public.bookings
    set payment_status = 'partial',
        mp_payment_id  = coalesce(p_external_id, mp_payment_id),
        paid_amount    = v_paid_total
    where id = v_booking.id;
  end if;

  return query select v_booking.id, v_match.id, false;
end;
$$;

revoke execute on function public.apply_challenge_split_payment(uuid, uuid, text, text, text, numeric, jsonb) from public, anon, authenticated;
grant execute on function public.apply_challenge_split_payment(uuid, uuid, text, text, text, numeric, jsonb) to service_role;
