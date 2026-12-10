-- ============================================================
-- Timbo · 0008 · Contacto del jugador para el complejo
-- ============================================================
-- El staff puede ver nombre y teléfono de quien reservó en su complejo para
-- coordinar por WhatsApp. La tabla `profiles` sigue cerrada bajo RLS: esta
-- función solo devuelve los contactos de reservas del propio complejo.

create or replace function public.booking_contacts(p_booking_ids uuid[])
returns table (
  booking_id uuid,
  full_name  text,
  phone      text
)
language sql
security definer
set search_path = ''
stable
as $$
  select b.id, p.full_name, p.phone
  from public.bookings b
  join public.courts c on c.id = b.court_id
  join public.profiles p on p.id = b.profile_id
  where b.id = any (p_booking_ids)
    and public.is_venue_staff(c.venue_id);
$$;

revoke execute on function public.booking_contacts(uuid[]) from public, anon;
grant execute on function public.booking_contacts(uuid[]) to authenticated, service_role;
