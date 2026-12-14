-- ============================================================
-- Timbo · 0009 · Publicación gratuita de complejos + comisión por reserva
-- ============================================================

-- ---------- 1. Permitir publicar / pausar complejo sin abono mensual ----------
create or replace function public.set_venue_visibility(
  p_venue_id uuid,
  p_publish  boolean
)
returns public.venues
language plpgsql security definer set search_path = ''
as $$
declare
  v_venue public.venues;
begin
  if not public.is_venue_staff(p_venue_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  select * into v_venue from public.venues where id = p_venue_id for update;
  if not found then
    raise exception 'Complejo inexistente' using errcode = 'P0002';
  end if;

  if p_publish then
    if v_venue.status = 'suspended' then
      raise exception 'Este complejo está suspendido. Contactá a soporte.' using errcode = 'P0001';
    end if;

    update public.venues
    set status = 'active'
    where id = p_venue_id
    returning * into v_venue;
  else
    if v_venue.status = 'active' then
      update public.venues
      set status = 'draft'
      where id = p_venue_id
      returning * into v_venue;
    end if;
  end if;

  return v_venue;
end;
$$;

revoke execute on function public.set_venue_visibility(uuid, boolean) from public, anon;
grant execute on function public.set_venue_visibility(uuid, boolean) to authenticated, service_role;

-- ---------- 2. Desactivar el cron de auto-bloqueo por abono vencido ----------
do $$
begin
  if exists (select 1 from cron.job where jobname = 'timbo-expire-venues') then
    perform cron.unschedule('timbo-expire-venues');
  end if;
end;
$$;
