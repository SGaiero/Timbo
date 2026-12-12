-- ============================================================
-- Timbo · 0007 · Cobros de reservas directo al Mercado Pago del complejo
-- ============================================================

-- ---------- 1. Flag público en venues ----------
alter table public.venues
  add column if not exists mp_connected boolean not null default false;

-- ---------- 2. Credenciales MP por complejo (solo service_role) ----------
create table if not exists public.venue_mercadopago_accounts (
  venue_id        uuid primary key references public.venues (id) on delete cascade,
  connection_type text not null default 'token'
                  check (connection_type in ('oauth', 'token')),
  mp_user_id      text,
  mp_nickname     text,
  mp_email        text,
  access_token    text not null,
  refresh_token   text,
  public_key      text,
  expires_at      timestamptz,
  connected_by    uuid references public.profiles (id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

alter table public.venue_mercadopago_accounts enable row level security;
revoke all on public.venue_mercadopago_accounts from anon, authenticated;

create trigger set_updated_at
before update on public.venue_mercadopago_accounts
for each row execute function public.set_updated_at();

-- ---------- 3. Estado de pago en bookings ----------
alter table public.bookings
  add column if not exists payment_status text not null default 'none'
    check (payment_status in ('none', 'pending', 'approved', 'rejected', 'refunded')),
  add column if not exists mp_preference_id text,
  add column if not exists mp_payment_id text,
  add column if not exists paid_at timestamptz,
  add column if not exists paid_amount numeric(12,2);

-- ---------- 4. Historial de pagos de reservas ----------
create table if not exists public.booking_payments (
  id            uuid primary key default gen_random_uuid(),
  booking_id    uuid not null references public.bookings (id) on delete cascade,
  venue_id      uuid not null references public.venues (id) on delete cascade,
  provider      text not null default 'mercadopago',
  external_id   text unique,
  preference_id text,
  amount        numeric(12,2) not null check (amount >= 0),
  currency      char(3) not null default 'ARS',
  status        text not null
                check (status in ('pending', 'approved', 'rejected', 'refunded')),
  raw_payload   jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

create index if not exists booking_payments_booking_idx
  on public.booking_payments (booking_id, created_at desc);

alter table public.booking_payments enable row level security;

create policy booking_payments_read_parties on public.booking_payments
  for select to authenticated
  using (
    public.is_venue_staff(venue_id)
    or exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (
          b.profile_id = (select auth.uid())
          or (b.team_id is not null and public.is_team_captain(b.team_id))
        )
    )
  );

revoke insert, update, delete on public.booking_payments from anon, authenticated;

-- ---------- 5. Actualizar create_booking para soportar hold de pago ----------
drop function if exists public.create_booking(uuid, timestamptz, timestamptz, uuid, text);

create or replace function public.create_booking(
  p_court_id        uuid,
  p_starts_at       timestamptz,
  p_ends_at         timestamptz,
  p_team_id         uuid default null,
  p_notes           text default null,
  p_require_payment boolean default false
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

  v_status := case
    when p_require_payment and v_total > 0 then 'pending'::public.booking_status
    when v_venue.auto_confirm then 'confirmed'::public.booking_status
    else 'pending'::public.booking_status
  end;

  insert into public.bookings (
    court_id, profile_id, team_id, starts_at, ends_at, status,
    price_total, notes, hold_expires_at, confirmed_at, payment_status
  )
  values (
    v_court.id, v_uid, p_team_id, p_starts_at, p_ends_at, v_status,
    v_total, p_notes,
    case when v_status = 'pending' then now() + interval '15 minutes' end,
    case when v_status = 'confirmed' then now() end,
    case when p_require_payment and v_total > 0 then 'pending' else 'none' end
  )
  returning * into v_booking;

  return v_booking;
exception
  when exclusion_violation then
    raise exception 'Ese horario ya está reservado' using errcode = 'P0001';
end;
$$;

revoke execute on function public.create_booking(uuid, timestamptz, timestamptz, uuid, text, boolean) from public, anon;
grant execute on function public.create_booking(uuid, timestamptz, timestamptz, uuid, text, boolean) to authenticated, service_role;

-- ---------- 6. Aplicar pago aprobado de reserva (solo service_role) ----------
create or replace function public.apply_booking_payment(
  p_booking_id    uuid,
  p_external_id   text,
  p_preference_id text,
  p_amount        numeric,
  p_raw_payload   jsonb default '{}'::jsonb
)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_booking  public.bookings;
  v_venue_id uuid;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Reserva inexistente' using errcode = 'P0002';
  end if;

  if p_external_id is not null and exists (
    select 1 from public.booking_payments where external_id = p_external_id
  ) then
    return v_booking;
  end if;

  select c.venue_id into v_venue_id
  from public.courts c
  where c.id = v_booking.court_id;

  insert into public.booking_payments (
    booking_id,
    venue_id,
    provider,
    external_id,
    preference_id,
    amount,
    currency,
    status,
    raw_payload
  )
  values (
    p_booking_id,
    v_venue_id,
    'mercadopago',
    p_external_id,
    p_preference_id,
    coalesce(p_amount, v_booking.price_total),
    'ARS',
    'approved',
    coalesce(p_raw_payload, '{}'::jsonb)
  );

  update public.bookings
  set payment_status  = 'approved',
      mp_payment_id   = coalesce(p_external_id, mp_payment_id),
      mp_preference_id = coalesce(nullif(p_preference_id, ''), mp_preference_id),
      paid_at         = coalesce(paid_at, now()),
      paid_amount     = coalesce(p_amount, price_total),
      status          = case
        when status = 'pending' then 'confirmed'::public.booking_status
        else status
      end,
      confirmed_at    = case
        when status = 'pending' then coalesce(confirmed_at, now())
        else confirmed_at
      end,
      hold_expires_at = case
        when status = 'pending' then null
        else hold_expires_at
      end
  where id = p_booking_id
  returning * into v_booking;

  update public.matches
  set status = 'confirmed'
  where booking_id = p_booking_id and status = 'scheduled';

  return v_booking;
end;
$$;

revoke execute on function public.apply_booking_payment(uuid, text, text, numeric, jsonb) from public, anon, authenticated;
grant execute on function public.apply_booking_payment(uuid, text, text, numeric, jsonb) to service_role;
