-- ============================================================
-- Timbo · 0007 · Timeout de envíos en la cola
-- ============================================================
-- Si un proceso muere con una fila en `sending`, un envío con reintentos
-- agotados no puede quedar colgado para siempre.

create or replace function public.claim_notification_batch(p_limit integer default 25)
returns setof public.notification_queue
language plpgsql security definer set search_path = ''
as $$
declare
  v_row public.notification_queue;
begin
  update public.notification_queue
  set status = 'pending',
      claimed_at = null,
      last_error = 'Reintento tras timeout de envío'
  where status = 'sending'
    and claimed_at < now() - interval '10 minutes'
    and attempts < 3;

  update public.notification_queue
  set status = 'failed',
      claimed_at = null,
      last_error = 'Timeout de envío agotado'
  where status = 'sending'
    and claimed_at < now() - interval '10 minutes'
    and attempts >= 3;

  for v_row in
    select *
    from public.notification_queue
    where status = 'pending'
      and scheduled_for <= now()
    order by scheduled_for
    limit greatest(1, least(coalesce(p_limit, 25), 100))
    for update skip locked
  loop
    update public.notification_queue
    set status = 'sending',
        attempts = attempts + 1,
        claimed_at = now()
    where id = v_row.id
    returning * into v_row;

    return next v_row;
  end loop;
end;
$$;

revoke execute on function public.claim_notification_batch(integer) from public, anon, authenticated;
grant execute on function public.claim_notification_batch(integer) to service_role;
