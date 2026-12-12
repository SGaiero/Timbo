-- ---------- Tipo de cuenta ----------
-- Separa explícitamente a los jugadores de los dueños/gestores de complejos.
-- null = todavía no eligió (se resuelve en el onboarding).
create type public.account_type as enum ('player', 'venue');

alter table public.profiles
  add column account_type public.account_type;

-- Quienes ya gestionan un complejo pasan a ser cuentas de complejo.
update public.profiles p
set account_type = 'venue'
where exists (
  select 1 from public.venue_staff s where s.profile_id = p.id
);

-- El alta de perfil toma el tipo elegido durante el registro (si vino).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account text := new.raw_user_meta_data ->> 'account_type';
begin
  insert into public.profiles (id, full_name, avatar_url, account_type)
  values (
    new.id,
    case
      when char_length(coalesce(new.raw_user_meta_data ->> 'full_name', '')) >= 2
        then left(new.raw_user_meta_data ->> 'full_name', 80)
      when char_length(split_part(coalesce(new.email, ''), '@', 1)) >= 2
        then left(split_part(coalesce(new.email, ''), '@', 1), 80)
      else 'Jugador'
    end,
    new.raw_user_meta_data ->> 'avatar_url',
    case
      when v_account in ('player', 'venue') then v_account::public.account_type
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Un complejo nuevo convierte al creador en cuenta de complejo (por si se
-- sumó desde una cuenta de jugador).
create or replace function public.mark_venue_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set account_type = 'venue'
  where id = new.profile_id
    and (account_type is distinct from 'venue');
  return new;
end;
$$;

drop trigger if exists mark_venue_account on public.venue_staff;
create trigger mark_venue_account
after insert on public.venue_staff
for each row execute function public.mark_venue_account();
