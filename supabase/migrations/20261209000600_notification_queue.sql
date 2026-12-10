-- ============================================================
-- Timbo · 0006 · Cola de notificaciones
-- ============================================================
-- Los envíos salen de la request del usuario y se reintentan desde el job
-- diario. La tabla es solo para service_role: no se expone a la app.

create table public.notification_queue (
  id             uuid primary key default gen_random_uuid(),
  channel        text not null default 'email'
                   check (channel in ('email', 'whatsapp')),
  template       text not null,
  recipient      text not null,
  recipient_name text,
  subject        text,
  body_html      text,
  body_text      text,
  payload        jsonb not null default '{}'::jsonb,
  status         text not null default 'pending'
                   check (status in ('pending', 'sending', 'sent', 'failed', 'skipped')),
  attempts       smallint not null default 0 check (attempts >= 0),
  scheduled_for  timestamptz not null default now(),
  claimed_at     timestamptz,
  sent_at        timestamptz,
  last_error     text,
  dedupe_key     text unique,
  created_at     timestamptz not null default now()
);

create index notification_queue_due_idx
  on public.notification_queue (scheduled_for)
  where status = 'pending';

alter table public.notification_queue enable row level security;

-- Sin políticas: service_role (BYPASSRLS) es el único que la usa.
revoke all on public.notification_queue from anon, authenticated;

-- ---------- Claim atómico ----------
-- Marca un lote como `sending` y lo devuelve. Si un proceso muere a mitad de
-- envío, el siguiente run libera las filas abandonadas después de 10 minutos.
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
