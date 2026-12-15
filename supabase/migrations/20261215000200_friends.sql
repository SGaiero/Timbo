-- Timbo: sistema de amigos para facilitar el armado de equipos

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

create unique index if not exists friendships_pair_unique
  on public.friendships (
    least(requester_id, addressee_id),
    greatest(requester_id, addressee_id)
  );

create index if not exists friendships_requester_idx
  on public.friendships (requester_id, status);

create index if not exists friendships_addressee_idx
  on public.friendships (addressee_id, status);

alter table public.friendships enable row level security;

create policy "friendships_select_own" on public.friendships
  for select to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "friendships_insert_own" on public.friendships
  for insert to authenticated
  with check (auth.uid() = requester_id);

create policy "friendships_update_own" on public.friendships
  for update to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id)
  with check (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "friendships_delete_own" on public.friendships
  for delete to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

create or replace function public.search_players_for_friend(p_query text)
returns table (
  profile_id uuid,
  full_name text,
  avatar_url text,
  city_name text,
  friendship_id uuid,
  friendship_status text,
  is_requester boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select auth.uid() as uid
  ),
  trimmed as (
    select trim(coalesce(p_query, '')) as q
  )
  select
    p.id as profile_id,
    p.full_name,
    p.avatar_url,
    coalesce(c.name, '') as city_name,
    f.id as friendship_id,
    f.status as friendship_status,
    coalesce(f.requester_id = me.uid, false) as is_requester
  from public.public_profiles p
  cross join me
  cross join trimmed t
  left join public.cities c on c.id = p.city_id
  left join public.friendships f
    on (
      (f.requester_id = me.uid and f.addressee_id = p.id)
      or (f.addressee_id = me.uid and f.requester_id = p.id)
    )
  where me.uid is not null
    and length(t.q) >= 2
    and p.id <> me.uid
    and p.full_name ilike ('%' || t.q || '%')
  order by
    case when f.status = 'accepted' then 0 when f.status = 'pending' then 1 else 2 end,
    p.full_name asc
  limit 15;
$$;

create or replace function public.send_friend_request(p_target_id uuid)
returns public.friendships
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.friendships;
  v_result public.friendships;
begin
  if v_uid is null then
    raise exception 'Iniciá sesión para agregar amigos.';
  end if;
  if p_target_id is null or p_target_id = v_uid then
    raise exception 'Jugador inválido.';
  end if;

  if not exists (select 1 from public.profiles where id = p_target_id) then
    raise exception 'No encontramos ese jugador.';
  end if;

  select * into v_existing
  from public.friendships
  where least(requester_id, addressee_id) = least(v_uid, p_target_id)
    and greatest(requester_id, addressee_id) = greatest(v_uid, p_target_id)
  limit 1;

  if found then
    if v_existing.status = 'accepted' then
      return v_existing;
    end if;

    if v_existing.status = 'pending' and v_existing.addressee_id = v_uid then
      update public.friendships
      set status = 'accepted', updated_at = now()
      where id = v_existing.id
      returning * into v_result;
      return v_result;
    end if;

    if v_existing.status = 'pending' then
      return v_existing;
    end if;

    update public.friendships
    set requester_id = v_uid,
        addressee_id = p_target_id,
        status = 'pending',
        updated_at = now()
    where id = v_existing.id
    returning * into v_result;
    return v_result;
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (v_uid, p_target_id, 'pending')
  returning * into v_result;

  return v_result;
end;
$$;

create or replace function public.respond_friend_request(
  p_friendship_id uuid,
  p_accept boolean
)
returns public.friendships
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.friendships;
begin
  if v_uid is null then
    raise exception 'Iniciá sesión para continuar.';
  end if;

  select * into v_row
  from public.friendships
  where id = p_friendship_id
    and addressee_id = v_uid
    and status = 'pending';

  if not found then
    raise exception 'No encontramos esa solicitud de amistad.';
  end if;

  if p_accept then
    update public.friendships
    set status = 'accepted', updated_at = now()
    where id = v_row.id
    returning * into v_row;
  else
    delete from public.friendships
    where id = v_row.id
    returning * into v_row;
  end if;

  return v_row;
end;
$$;

create or replace function public.remove_friend(p_friendship_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Iniciá sesión para continuar.';
  end if;

  delete from public.friendships
  where id = p_friendship_id
    and (requester_id = v_uid or addressee_id = v_uid);
end;
$$;
