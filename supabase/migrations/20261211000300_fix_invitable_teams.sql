-- ============================================================
-- Timbo · 0012b · Fix búsqueda de rivales
-- ============================================================
-- El subselect de formato chocaba con la columna de salida `format`
-- del RETURNS TABLE. Se califica la tabla interna.

create or replace function public.search_invitable_teams(
  p_challenge_id uuid,
  p_query        text
)
returns table (
  team_id      uuid,
  name         text,
  description  text,
  logo_url     text,
  format       public.football_format,
  city_name    text,
  member_count integer,
  captain_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_challenge public.challenges;
  v_query     text := trim(coalesce(p_query, ''));
begin
  select * into v_challenge
  from public.challenges
  where id = p_challenge_id;

  if not found then
    raise exception 'Desafío inexistente' using errcode = 'P0002';
  end if;
  if not public.is_team_captain(v_challenge.team_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if char_length(v_query) < 2 then
    return;
  end if;

  return query
  select
    t.id,
    t.name,
    t.description,
    t.logo_url,
    t.format,
    c.name,
    (
      select count(*)::integer
      from public.team_members m
      where m.team_id = t.id and m.status = 'active'
    ),
    (
      select p.full_name
      from public.team_members m
      join public.profiles p on p.id = m.profile_id
      where m.team_id = t.id
        and m.member_role = 'captain'
        and m.status = 'active'
      limit 1
    )
  from public.teams t
  join public.cities c on c.id = t.city_id
  where t.status = 'active'
    and t.id <> v_challenge.team_id
    and t.format = (
      select challenge_team.format
      from public.teams challenge_team
      where challenge_team.id = v_challenge.team_id
    )
    and position(lower(v_query) in lower(t.name)) > 0
    and exists (
      select 1
      from public.team_members m
      where m.team_id = t.id
        and m.member_role = 'captain'
        and m.status = 'active'
    )
    and not exists (
      select 1
      from public.challenge_applications a
      where a.challenge_id = p_challenge_id and a.team_id = t.id
    )
    and not exists (
      select 1
      from public.challenge_invitations i
      where i.challenge_id = p_challenge_id
        and i.team_id = t.id
        and i.status = 'pending'
    )
  order by t.name
  limit 10;
end;
$$;

revoke execute on function public.search_invitable_teams(uuid, text) from public, anon;
grant execute on function public.search_invitable_teams(uuid, text) to authenticated, service_role;
