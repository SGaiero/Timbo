-- ============================================================
-- Timbo · 0007 · Programación efectiva de expiración de holds
-- ============================================================
-- 0004 sólo programaba el job si pg_cron ya estaba instalado. En proyectos
-- donde la extensión aún no estaba habilitada, el job nunca se creaba. Acá se
-- habilita pg_cron (si está disponible) y se deja el job idempotente.

create extension if not exists pg_cron;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'timbo-expire-holds') then
    perform cron.unschedule('timbo-expire-holds');
  end if;

  perform cron.schedule(
    'timbo-expire-holds',
    '* * * * *',
    'select public.expire_pending_bookings();'
  );
end;
$$;
