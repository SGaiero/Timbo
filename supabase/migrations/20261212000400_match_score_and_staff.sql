-- ============================================================
-- Timbo · 0010 · Resultado de partido y gestión de staff
-- ============================================================

-- ---------- Registrar resultado de un partido ----------
create or replace function public.record_match_score(
  p_match_id   uuid,
  p_home_score smallint,
  p_away_score smallint
)
returns public.matches
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_match public.matches;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;

  if p_home_score is null or p_away_score is null or p_home_score < 0 or p_away_score < 0 then
    raise exception 'El resultado debe ser mayor o igual a 0' using errcode = 'P0001';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'Partido inexistente' using errcode = 'P0002';
  end if;

  if v_match.status = 'cancelled' then
    raise exception 'No se puede cargar el resultado de un partido cancelado' using errcode = 'P0001';
  end if;

  if not (
    public.is_team_captain(v_match.home_team_id)
    or public.is_team_captain(v_match.away_team_id)
  ) then
    raise exception 'Solo el capitán de alguno de los equipos puede cargar el resultado' using errcode = '42501';
  end if;

  update public.matches
  set home_score = p_home_score,
      away_score = p_away_score,
      status = 'played'
  where id = p_match_id
  returning * into v_match;

  return v_match;
end;
$$;

-- ---------- Gestión de staff del complejo ----------
create or replace function public.add_venue_staff(
  p_venue_id uuid,
  p_email    text,
  p_role     public.staff_role default 'manager'
)
returns public.venue_staff
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_email      text := lower(trim(coalesce(p_email, '')));
  v_target_id  uuid;
  v_staff      public.venue_staff;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;

  if not public.is_venue_owner(p_venue_id) then
    raise exception 'Solo el dueño del complejo puede gestionar el equipo' using errcode = '42501';
  end if;

  if v_email = '' then
    raise exception 'Ingresá un email válido' using errcode = 'P0001';
  end if;

  select u.id into v_target_id
  from auth.users u
  where lower(u.email) = v_email
  limit 1;

  if v_target_id is null or not exists (
    select 1 from public.profiles p where p.id = v_target_id
  ) then
    raise exception 'No encontramos una cuenta con ese email. Pedile que se registre primero.' using errcode = 'P0002';
  end if;

  insert into public.venue_staff (venue_id, profile_id, staff_role)
  values (p_venue_id, v_target_id, coalesce(p_role, 'manager'))
  on conflict (venue_id, profile_id) do update
  set staff_role = case
    when public.venue_staff.staff_role = 'owner' then 'owner'::public.staff_role
    else excluded.staff_role
  end
  returning * into v_staff;

  return v_staff;
end;
$$;

create or replace function public.remove_venue_staff(
  p_venue_id   uuid,
  p_profile_id uuid
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_target_role public.staff_role;
  v_owner_count integer;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;

  if not public.is_venue_owner(p_venue_id) then
    raise exception 'Solo el dueño del complejo puede quitar accesos' using errcode = '42501';
  end if;

  if p_profile_id = v_uid then
    raise exception 'No podés quitarte tu propio acceso' using errcode = 'P0001';
  end if;

  select staff_role into v_target_role
  from public.venue_staff
  where venue_id = p_venue_id and profile_id = p_profile_id;

  if not found then
    raise exception 'Esa persona no forma parte del equipo' using errcode = 'P0002';
  end if;

  if v_target_role = 'owner' then
    select count(*) into v_owner_count
    from public.venue_staff
    where venue_id = p_venue_id and staff_role = 'owner';

    if v_owner_count <= 1 then
      raise exception 'El complejo debe conservar al menos un dueño' using errcode = 'P0001';
    end if;
  end if;

  delete from public.venue_staff
  where venue_id = p_venue_id and profile_id = p_profile_id;
end;
$$;

revoke execute on function public.record_match_score(uuid, smallint, smallint) from public, anon;
grant execute on function public.record_match_score(uuid, smallint, smallint) to authenticated, service_role;

revoke execute on function public.add_venue_staff(uuid, text, public.staff_role) from public, anon;
grant execute on function public.add_venue_staff(uuid, text, public.staff_role) to authenticated, service_role;

revoke execute on function public.remove_venue_staff(uuid, uuid) from public, anon;
grant execute on function public.remove_venue_staff(uuid, uuid) to authenticated, service_role;
