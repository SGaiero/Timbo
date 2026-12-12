-- ============================================================
-- Timbo · 0005 · Notificaciones in-app de reservas (campana)
-- ============================================================

create table public.user_notifications (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind       text not null check (
    kind in ('booking_created', 'booking_confirmed', 'booking_cancelled')
  ),
  title      text not null,
  body       text,
  href       text,
  booking_id uuid references public.bookings (id) on delete cascade,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index user_notifications_unread_idx
  on public.user_notifications (profile_id, created_at desc)
  where read_at is null;

create index user_notifications_profile_idx
  on public.user_notifications (profile_id, created_at desc);

alter table public.user_notifications enable row level security;

create policy user_notifications_read_self on public.user_notifications
  for select to authenticated
  using (profile_id = (select auth.uid()));

create policy user_notifications_update_self on public.user_notifications
  for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

revoke insert, delete on public.user_notifications from anon, authenticated;
revoke update on public.user_notifications from authenticated;
grant update (read_at) on public.user_notifications to authenticated;

create or replace function public.notify_booking_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_court_name text;
  v_venue_id   uuid;
  v_venue_name text;
  v_timezone   text;
  v_when       text;
  v_body       text;
  v_uid        uuid := (select auth.uid());
begin
  select c.name, v.id, v.name, v.timezone
    into v_court_name, v_venue_id, v_venue_name, v_timezone
  from public.courts c
  join public.venues v on v.id = c.venue_id
  where c.id = new.court_id;

  if not found then
    return new;
  end if;

  v_when := to_char(
    new.starts_at at time zone coalesce(v_timezone, 'America/Argentina/Buenos_Aires'),
    'DD/MM HH24:MI'
  );
  v_body := v_court_name || ' · ' || v_venue_name || ' · ' || v_when;

  if tg_op = 'INSERT' then
    -- Si la carga alguien del staff (reserva manual), no generamos aviso al propio complejo.
    if not public.is_court_staff(new.court_id) then
      insert into public.user_notifications (profile_id, kind, title, body, href, booking_id)
      select
        s.profile_id,
        'booking_created',
        case
          when new.status = 'confirmed' then 'Nueva reserva confirmada'
          else 'Nueva solicitud de reserva'
        end,
        v_body,
        '/panel/reservas',
        new.id
      from public.venue_staff s
      where s.venue_id = v_venue_id;
    end if;

    return new;
  end if;

  if tg_op = 'UPDATE' then
    if old.status = 'pending' and new.status = 'confirmed' then
      if new.profile_id is distinct from v_uid then
        insert into public.user_notifications (profile_id, kind, title, body, href, booking_id)
        values (
          new.profile_id,
          'booking_confirmed',
          'Reserva confirmada',
          v_body,
          '/reservas/' || new.id::text,
          new.id
        );
      end if;
    elsif old.status in ('pending', 'confirmed') and new.status = 'cancelled' then
      if new.cancelled_by = new.profile_id then
        insert into public.user_notifications (profile_id, kind, title, body, href, booking_id)
        select
          s.profile_id,
          'booking_cancelled',
          'Reserva cancelada',
          v_body,
          '/panel/reservas',
          new.id
        from public.venue_staff s
        where s.venue_id = v_venue_id
          and s.profile_id <> new.cancelled_by;
      elsif new.cancelled_by is not null then
        insert into public.user_notifications (profile_id, kind, title, body, href, booking_id)
        values (
          new.profile_id,
          'booking_cancelled',
          'Tu reserva fue cancelada',
          v_body,
          '/reservas/' || new.id::text,
          new.id
        );
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_booking_notify on public.bookings;
create trigger on_booking_notify
after insert or update of status on public.bookings
for each row execute function public.notify_booking_change();
