-- ============================================================
-- Timbo · 0006 · Fix de disponibilidad
-- ============================================================
-- `available_slots` generaba slots para todas las filas de la grilla del día
-- sin filtrar por el día de la semana pedido, devolviendo una semana entera de
-- horarios para una sola fecha. Se agrega el filtro por `weekday`.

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
