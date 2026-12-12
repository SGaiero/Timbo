-- ============================================================
-- Timbo · 0006 · Suscripciones de complejos, auto-bloqueo, admin y Mercado Pago
-- ============================================================

-- ---------- 1. Admin flag en profiles ----------
alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- El usuario nunca puede auto-asignarse is_admin.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_url, city_id, account_type) on public.profiles to authenticated;

-- ---------- 2. Vencimiento de abono en venues ----------
alter table public.venues
  add column if not exists active_until timestamptz;

-- Si ya había complejos publicados antes de esta migración, les damos 30 días iniciales.
update public.venues
set active_until = now() + interval '30 days'
where status = 'active'
  and active_until is null;

-- El staff ya no puede cambiar status ni active_until directamente por UPDATE.
revoke update on public.venues from authenticated;
grant update (
  name,
  description,
  address,
  phone,
  cover_url,
  lat,
  lng,
  auto_confirm,
  cancellation_hours
) on public.venues to authenticated;

-- ---------- 3. Historial de pagos de abono ----------
create table public.venue_payments (
  id            uuid primary key default gen_random_uuid(),
  venue_id      uuid not null references public.venues (id) on delete cascade,
  provider      text not null default 'mercadopago'
                check (provider in ('mercadopago', 'manual')),
  external_id   text unique,
  preference_id text,
  amount        numeric(12,2) not null check (amount >= 0),
  currency      char(3) not null default 'ARS',
  status        text not null
                check (status in ('pending', 'approved', 'rejected', 'refunded')),
  days_granted  integer not null default 30 check (days_granted > 0),
  period_start  timestamptz,
  period_end    timestamptz,
  raw_payload   jsonb not null default '{}'::jsonb,
  created_by    uuid references public.profiles (id),
  created_at    timestamptz not null default now()
);

create index venue_payments_venue_idx
  on public.venue_payments (venue_id, created_at desc);

alter table public.venue_payments enable row level security;

create policy venue_payments_read_staff_or_admin on public.venue_payments
  for select to authenticated
  using (
    public.is_venue_staff(venue_id)
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_admin = true
    )
  );

revoke insert, update, delete on public.venue_payments from anon, authenticated;

-- ---------- 4. Restringir create_venue a cuentas de complejo ----------
create or replace function public.create_venue(
  p_name        text,
  p_address     text,
  p_city_id     bigint,
  p_phone       text default null,
  p_description text default null,
  p_lat         double precision default null,
  p_lng         double precision default null
)
returns public.venues
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid          uuid := auth.uid();
  v_account_type public.account_type;
  v_is_admin     boolean;
  v_slug         text;
  v_venue        public.venues;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;

  select account_type, is_admin
    into v_account_type, v_is_admin
  from public.profiles
  where id = v_uid;

  if v_account_type is distinct from 'venue' and not coalesce(v_is_admin, false) then
    raise exception 'Solo las cuentas de complejo pueden crear complejos' using errcode = '42501';
  end if;

  v_slug := trim(both '-' from lower(regexp_replace(p_name, '[^a-zA-Z0-9]+', '-', 'g')));
  v_slug := coalesce(nullif(v_slug, ''), 'complejo') || '-' ||
            substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  insert into public.venues (name, slug, description, address, city_id, lat, lng, phone)
  values (trim(p_name), v_slug, p_description, p_address, p_city_id, p_lat, p_lng, p_phone)
  returning * into v_venue;

  insert into public.venue_staff (venue_id, profile_id, staff_role)
  values (v_venue.id, v_uid, 'owner');

  return v_venue;
end;
$$;

-- ---------- 5. Publicar / pausar complejo (solo con abono vigente) ----------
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
    if v_venue.active_until is null or v_venue.active_until <= now() then
      raise exception 'Necesitás un abono activo para publicar tu complejo' using errcode = 'P0001';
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

-- ---------- 6. Aplicar pago de Mercado Pago (solo service_role) ----------
create or replace function public.apply_venue_subscription_payment(
  p_venue_id      uuid,
  p_external_id   text,
  p_preference_id text,
  p_amount        numeric,
  p_days          integer default 30,
  p_raw_payload   jsonb default '{}'::jsonb
)
returns public.venues
language plpgsql security definer set search_path = ''
as $$
declare
  v_venue        public.venues;
  v_period_start timestamptz;
  v_period_end   timestamptz;
  v_ready        boolean;
begin
  select * into v_venue from public.venues where id = p_venue_id for update;
  if not found then
    raise exception 'Complejo inexistente' using errcode = 'P0002';
  end if;

  -- Idempotencia por payment_id de Mercado Pago
  if p_external_id is not null and exists (
    select 1 from public.venue_payments where external_id = p_external_id
  ) then
    return v_venue;
  end if;

  v_period_start := greatest(coalesce(v_venue.active_until, now()), now());
  v_period_end   := v_period_start + make_interval(days => greatest(1, p_days));

  insert into public.venue_payments (
    venue_id,
    provider,
    external_id,
    preference_id,
    amount,
    currency,
    status,
    days_granted,
    period_start,
    period_end,
    raw_payload
  )
  values (
    p_venue_id,
    'mercadopago',
    p_external_id,
    p_preference_id,
    coalesce(p_amount, 0),
    'ARS',
    'approved',
    greatest(1, p_days),
    v_period_start,
    v_period_end,
    coalesce(p_raw_payload, '{}'::jsonb)
  );

  -- Si el complejo estaba suspendido (o en borrador ya listo con canchas), se reactiva solo.
  select exists (
    select 1
    from public.courts c
    where c.venue_id = p_venue_id
      and c.is_active = true
      and exists (select 1 from public.court_rates r where r.court_id = c.id)
      and exists (select 1 from public.court_availability a where a.court_id = c.id)
  ) into v_ready;

  update public.venues
  set active_until = v_period_end,
      status = case
        when status = 'suspended' then 'active'::public.venue_status
        when status = 'draft' and v_ready then 'active'::public.venue_status
        else status
      end
  where id = p_venue_id
  returning * into v_venue;

  return v_venue;
end;
$$;

revoke execute on function public.apply_venue_subscription_payment(uuid, text, text, numeric, integer, jsonb) from public, anon, authenticated;
grant execute on function public.apply_venue_subscription_payment(uuid, text, text, numeric, integer, jsonb) to service_role;

-- ---------- 7. Auto-bloqueo por abono vencido ----------
create or replace function public.expire_venue_subscriptions()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.venues
  set status = 'suspended'
  where status = 'active'
    and (active_until is null or active_until <= now());

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.expire_venue_subscriptions() from public, anon, authenticated;
grant execute on function public.expire_venue_subscriptions() to service_role;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'timbo-expire-venues') then
    perform cron.unschedule('timbo-expire-venues');
  end if;

  perform cron.schedule(
    'timbo-expire-venues',
    '10 * * * *',
    'select public.expire_venue_subscriptions();'
  );
end;
$$;

-- ---------- 8. RPCs para /admin ----------
create or replace function public.admin_grant_venue_days(
  p_venue_id uuid,
  p_days     integer default 30,
  p_amount   numeric default 0
)
returns public.venues
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid          uuid := auth.uid();
  v_is_admin     boolean;
  v_venue        public.venues;
  v_period_start timestamptz;
  v_period_end   timestamptz;
begin
  select is_admin into v_is_admin from public.profiles where id = v_uid;
  if not coalesce(v_is_admin, false) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  select * into v_venue from public.venues where id = p_venue_id for update;
  if not found then
    raise exception 'Complejo inexistente' using errcode = 'P0002';
  end if;

  v_period_start := greatest(coalesce(v_venue.active_until, now()), now());
  v_period_end   := v_period_start + make_interval(days => greatest(1, p_days));

  insert into public.venue_payments (
    venue_id, provider, amount, currency, status, days_granted, period_start, period_end, created_by
  )
  values (
    p_venue_id, 'manual', coalesce(p_amount, 0), 'ARS', 'approved', greatest(1, p_days), v_period_start, v_period_end, v_uid
  );

  update public.venues
  set active_until = v_period_end,
      status = case
        when status = 'suspended' then 'active'::public.venue_status
        else status
      end
  where id = p_venue_id
  returning * into v_venue;

  return v_venue;
end;
$$;

create or replace function public.admin_set_venue_status(
  p_venue_id uuid,
  p_status   public.venue_status
)
returns public.venues
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_is_admin boolean;
  v_venue    public.venues;
begin
  select is_admin into v_is_admin from public.profiles where id = v_uid;
  if not coalesce(v_is_admin, false) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  update public.venues
  set status = p_status
  where id = p_venue_id
  returning * into v_venue;

  if not found then
    raise exception 'Complejo inexistente' using errcode = 'P0002';
  end if;

  return v_venue;
end;
$$;

revoke execute on function public.admin_grant_venue_days(uuid, integer, numeric) from public, anon;
grant execute on function public.admin_grant_venue_days(uuid, integer, numeric) to authenticated, service_role;

revoke execute on function public.admin_set_venue_status(uuid, public.venue_status) from public, anon;
grant execute on function public.admin_set_venue_status(uuid, public.venue_status) to authenticated, service_role;
