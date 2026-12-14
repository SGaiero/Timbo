-- ============================================================
-- Timbo · 0008 · Pago dividido 50/50 entre equipos en partidos
-- ============================================================

-- ---------- 1. Permitir estado 'partial' en bookings.payment_status ----------
do $$
declare
  v_con text;
begin
  select c.conname into v_con
  from pg_constraint c
  where c.conrelid = 'public.bookings'::regclass
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%payment_status%';

  if v_con is not null then
    execute format('alter table public.bookings drop constraint %I', v_con);
  end if;
end;
$$;

alter table public.bookings
  add constraint bookings_payment_status_check
  check (payment_status in ('none', 'pending', 'partial', 'approved', 'rejected', 'refunded'));

-- ---------- 2. Seguimiento por equipo en booking_payments ----------
alter table public.booking_payments
  add column if not exists team_id uuid references public.teams (id) on delete set null,
  add column if not exists team_side text check (team_side in ('home', 'away')),
  add column if not exists refunded_at timestamptz;

create unique index if not exists booking_payments_split_side_uidx
  on public.booking_payments (booking_id, team_side)
  where team_side is not null and status = 'approved' and refunded_at is null;

drop policy if exists booking_payments_read_parties on public.booking_payments;
create policy booking_payments_read_parties on public.booking_payments
  for select to authenticated
  using (
    public.is_venue_staff(venue_id)
    or public.is_match_participant(booking_id)
    or exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (
          b.profile_id = (select auth.uid())
          or (b.team_id is not null and public.is_team_captain(b.team_id))
        )
    )
  );

-- ---------- 3. Aplicar pago de una mitad del partido (solo service_role) ----------
create or replace function public.apply_match_split_payment(
  p_match_id      uuid,
  p_team_id       uuid,
  p_external_id   text,
  p_preference_id text,
  p_amount        numeric,
  p_raw_payload   jsonb default '{}'::jsonb
)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_match      public.matches;
  v_booking    public.bookings;
  v_venue_id   uuid;
  v_side       text;
  v_paid_sides integer;
  v_paid_total numeric(12,2);
begin
  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Partido inexistente' using errcode = 'P0002';
  end if;

  if p_team_id = v_match.home_team_id then
    v_side := 'home';
  elsif p_team_id = v_match.away_team_id then
    v_side := 'away';
  else
    raise exception 'El equipo no pertenece a este partido' using errcode = '42501';
  end if;

  select * into v_booking from public.bookings where id = v_match.booking_id for update;
  if not found then
    raise exception 'Reserva inexistente' using errcode = 'P0002';
  end if;

  -- Idempotencia por payment_id de Mercado Pago
  if p_external_id is not null and exists (
    select 1 from public.booking_payments where external_id = p_external_id
  ) then
    return v_booking;
  end if;

  -- Si este lado ya pagó y no fue reembolsado, no duplicar
  if exists (
    select 1 from public.booking_payments
    where booking_id = v_booking.id
      and team_side = v_side
      and status = 'approved'
      and refunded_at is null
  ) then
    return v_booking;
  end if;

  select c.venue_id into v_venue_id
  from public.courts c
  where c.id = v_booking.court_id;

  insert into public.booking_payments (
    booking_id,
    venue_id,
    team_id,
    team_side,
    provider,
    external_id,
    preference_id,
    amount,
    currency,
    status,
    raw_payload
  )
  values (
    v_booking.id,
    v_venue_id,
    p_team_id,
    v_side,
    'mercadopago',
    p_external_id,
    p_preference_id,
    coalesce(p_amount, round(v_booking.price_total / 2.0, 2)),
    'ARS',
    'approved',
    coalesce(p_raw_payload, '{}'::jsonb)
  );

  select count(distinct team_side), coalesce(sum(amount), 0)
    into v_paid_sides, v_paid_total
  from public.booking_payments
  where booking_id = v_booking.id
    and team_side is not null
    and status = 'approved'
    and refunded_at is null;

  if v_paid_sides >= 2 then
    update public.bookings
    set payment_status   = 'approved',
        mp_payment_id    = coalesce(p_external_id, mp_payment_id),
        mp_preference_id = coalesce(nullif(p_preference_id, ''), mp_preference_id),
        paid_at          = coalesce(paid_at, now()),
        paid_amount      = v_paid_total,
        status           = case
          when status = 'pending' then 'confirmed'::public.booking_status
          else status
        end,
        confirmed_at     = case
          when status = 'pending' then coalesce(confirmed_at, now())
          else confirmed_at
        end,
        hold_expires_at  = null
    where id = v_booking.id
    returning * into v_booking;

    update public.matches
    set status = 'confirmed'
    where id = p_match_id and status = 'scheduled';
  else
    update public.bookings
    set payment_status = 'partial',
        mp_payment_id  = coalesce(p_external_id, mp_payment_id),
        paid_amount    = v_paid_total
    where id = v_booking.id
    returning * into v_booking;
  end if;

  return v_booking;
end;
$$;

revoke execute on function public.apply_match_split_payment(uuid, uuid, text, text, numeric, jsonb) from public, anon, authenticated;
grant execute on function public.apply_match_split_payment(uuid, uuid, text, text, numeric, jsonb) to service_role;
