-- ============================================================
-- Timbo · 0004 · Limpieza de holds vencidos (opcional)
-- Requiere la extensión pg_cron habilitada en el proyecto.
-- Alternativa sin pg_cron: llamar expire_pending_bookings() desde
-- un Edge Function o un route handler protegido con CRON_SECRET.
-- ============================================================

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'timbo-expire-holds',
      '* * * * *',
      $job$ select public.expire_pending_bookings(); $job$
    );
  end if;
end;
$$;
