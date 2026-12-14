-- ============================================================
-- Timbo · Permitir borrar usuarios (auth.users / profiles)
-- sin perder historial de reservas, pagos, equipos ni partidos.
-- Pasa todas las FKs bloqueantes hacia profiles(id) a ON DELETE SET NULL.
-- ============================================================

do $$
declare
  v_item record;
  v_con  text;
begin
  for v_item in
    select *
    from (values
      ('bookings',                   'profile_id',   true),
      ('bookings',                   'cancelled_by', false),
      ('teams',                      'created_by',   true),
      ('team_invites',               'created_by',   true),
      ('court_blackouts',            'created_by',   false),
      ('challenges',                 'created_by',   true),
      ('challenge_applications',     'applied_by',   true),
      ('venue_payments',             'created_by',   false),
      ('venue_mercadopago_accounts', 'connected_by', false)
    ) as t(tbl, col, make_nullable)
  loop
    if v_item.make_nullable then
      execute format(
        'alter table public.%I alter column %I drop not null',
        v_item.tbl,
        v_item.col
      );
    end if;

    -- Buscar la FK actual sobre (tbl, col) que apunta a public.profiles
    select c.conname into v_con
    from pg_constraint c
    join pg_attribute a
      on a.attrelid = c.conrelid
     and a.attnum = any (c.conkey)
    where c.conrelid = format('public.%I', v_item.tbl)::regclass
      and c.contype = 'f'
      and c.confrelid = 'public.profiles'::regclass
      and a.attname = v_item.col
    limit 1;

    if v_con is not null then
      execute format('alter table public.%I drop constraint %I', v_item.tbl, v_con);
    end if;

    execute format(
      'alter table public.%I add constraint %I foreign key (%I) references public.profiles(id) on delete set null',
      v_item.tbl,
      v_item.tbl || '_' || v_item.col || '_fkey',
      v_item.col
    );
  end loop;
end;
$$;
