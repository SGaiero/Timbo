-- ============================================================
-- Timbo · 20261215000100 · Seña configurable, turnos fijos, caja y fotos
-- ============================================================

-- ---------- 1. Seña configurable en complejos ----------
alter table public.venues
  add column if not exists deposit_percent smallint not null default 100
    check (deposit_percent between 10 and 100);

-- ---------- 2. Foto por cancha ----------
alter table public.courts
  add column if not exists photo_url text;

-- ---------- 3. Turnos fijos (series recurrentes) ----------
create table if not exists public.booking_series (
  id             uuid primary key default gen_random_uuid(),
  venue_id       uuid not null references public.venues (id) on delete cascade,
  court_id       uuid not null references public.courts (id) on delete cascade,
  customer_name  text not null,
  customer_phone text,
  notes          text,
  weekday        smallint not null check (weekday between 0 and 6),
  starts_time    time not null,
  ends_time      time not null,
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);

alter table public.booking_series enable row level security;

create policy booking_series_staff_all on public.booking_series
  for all to authenticated
  using (public.is_venue_staff(venue_id))
  with check (public.is_venue_staff(venue_id));

-- ---------- 4. Cobro en cancha (caja) y vínculo de serie en bookings ----------
alter table public.bookings
  add column if not exists venue_paid_amount numeric(12,2) not null default 0,
  add column if not exists venue_paid_at timestamptz,
  add column if not exists series_id uuid references public.booking_series (id) on delete set null;

create index if not exists bookings_series_idx
  on public.bookings (series_id, starts_at)
  where series_id is not null;

-- ---------- 5. RPC para marcar cobro en cancha ----------
create or replace function public.mark_booking_venue_paid(
  p_booking_id uuid,
  p_amount     numeric default null
)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_booking  public.bookings;
  v_venue_id uuid;
  v_amount   numeric(12,2);
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Reserva inexistente' using errcode = 'P0002';
  end if;

  select c.venue_id into v_venue_id
  from public.courts c
  where c.id = v_booking.court_id;

  if not public.is_venue_staff(v_venue_id) then
    raise exception 'No tenés permisos sobre este complejo' using errcode = '42501';
  end if;

  v_amount := coalesce(
    p_amount,
    greatest(v_booking.price_total - coalesce(v_booking.paid_amount, 0), 0)
  );

  update public.bookings
  set venue_paid_amount = greatest(v_amount, 0),
      venue_paid_at     = case when v_amount > 0 then coalesce(venue_paid_at, now()) else null end
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

revoke execute on function public.mark_booking_venue_paid(uuid, numeric) from public, anon;
grant execute on function public.mark_booking_venue_paid(uuid, numeric) to authenticated, service_role;

-- ---------- 6. Bucket de Storage para fotos de complejos y canchas ----------
insert into storage.buckets (id, name, public)
values ('venues', 'venues', true)
on conflict (id) do nothing;

create policy "venues_media_read" on storage.objects
  for select
  using (bucket_id = 'venues');

create policy "venues_media_insert_staff" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'venues'
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_venue_staff(((storage.foldername(name))[1])::uuid)
  );

create policy "venues_media_update_staff" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'venues'
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_venue_staff(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'venues'
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_venue_staff(((storage.foldername(name))[1])::uuid)
  );

create policy "venues_media_delete_staff" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'venues'
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_venue_staff(((storage.foldername(name))[1])::uuid)
  );
