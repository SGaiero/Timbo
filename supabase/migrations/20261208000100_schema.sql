-- ============================================================
-- Timbo · 0001 · Esquema base (3FN)
-- Postgres 15+ / Supabase
-- ============================================================

create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;

-- ---------- Tipos cerrados (ENUM) ----------
create type public.venue_status        as enum ('draft', 'active', 'suspended');
create type public.staff_role          as enum ('owner', 'manager');
create type public.football_format     as enum ('f5', 'f7', 'f8', 'f11');
create type public.court_surface       as enum ('synthetic', 'natural', 'hybrid', 'hard');
create type public.team_status         as enum ('active', 'archived');
create type public.team_member_role    as enum ('captain', 'player');
create type public.team_member_status  as enum ('active', 'left');
create type public.booking_status      as enum ('pending', 'confirmed', 'cancelled', 'completed', 'no_show', 'expired');
create type public.challenge_status    as enum ('open', 'negotiating', 'matched', 'cancelled', 'expired');
create type public.application_status  as enum ('pending', 'accepted', 'rejected', 'withdrawn');
create type public.match_status        as enum ('scheduled', 'confirmed', 'played', 'cancelled');

-- ---------- Catálogos geográficos ----------
create table public.provinces (
  id   smallint generated always as identity primary key,
  name text not null unique
);

create table public.cities (
  id          bigint generated always as identity primary key,
  province_id smallint not null references public.provinces (id),
  name        text not null,
  unique (province_id, name)
);

-- ---------- Perfiles (extiende auth.users) ----------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null check (char_length(full_name) between 2 and 80),
  phone      text,
  avatar_url text,
  city_id    bigint references public.cities (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_city_idx on public.profiles (city_id);

-- ---------- Equipos ----------
create table public.teams (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 60),
  slug        text not null unique,
  format      public.football_format not null,
  city_id     bigint not null references public.cities (id),
  logo_url    text,
  description text,
  created_by  uuid not null references public.profiles (id),
  status      public.team_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index teams_city_format_idx on public.teams (city_id, format) where status = 'active';
create index teams_created_by_idx  on public.teams (created_by);

create table public.team_members (
  team_id       uuid not null references public.teams (id)    on delete cascade,
  profile_id    uuid not null references public.profiles (id) on delete cascade,
  member_role   public.team_member_role   not null default 'player',
  status        public.team_member_status not null default 'active',
  jersey_number smallint check (jersey_number between 1 and 99),
  joined_at     timestamptz not null default now(),
  primary key (team_id, profile_id)
);
-- Un solo capitán activo por equipo
create unique index team_members_one_captain on public.team_members (team_id)
  where member_role = 'captain' and status = 'active';
-- Dorsal único entre jugadores activos
create unique index team_members_jersey on public.team_members (team_id, jersey_number)
  where jersey_number is not null and status = 'active';
create index team_members_profile_idx on public.team_members (profile_id) where status = 'active';

create table public.team_invites (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams (id) on delete cascade,
  token       text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_by  uuid not null references public.profiles (id),
  expires_at  timestamptz,
  max_uses    smallint check (max_uses > 0),
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index team_invites_team_idx on public.team_invites (team_id);

-- Usos efectivos (el contador se deriva, no se duplica en team_invites)
create table public.team_invite_uses (
  invite_id  uuid not null references public.team_invites (id) on delete cascade,
  profile_id uuid not null references public.profiles (id)     on delete cascade,
  used_at    timestamptz not null default now(),
  primary key (invite_id, profile_id)
);

-- ---------- Complejos y canchas ----------
create table public.venues (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null check (char_length(name) between 2 and 80),
  slug               text not null unique,
  description        text,
  address            text not null,
  city_id            bigint not null references public.cities (id),
  lat                double precision,
  lng                double precision,
  phone              text,
  cover_url          text,
  timezone           text not null default 'America/Argentina/Buenos_Aires',
  auto_confirm       boolean not null default false,
  cancellation_hours smallint not null default 24 check (cancellation_hours >= 0),
  status             public.venue_status not null default 'draft',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index venues_city_idx on public.venues (city_id) where status = 'active';

create table public.venue_staff (
  venue_id   uuid not null references public.venues (id)   on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  staff_role public.staff_role not null default 'manager',
  created_at timestamptz not null default now(),
  primary key (venue_id, profile_id)
);
create unique index venue_staff_one_owner on public.venue_staff (venue_id)
  where staff_role = 'owner';
create index venue_staff_profile_idx on public.venue_staff (profile_id);

create table public.courts (
  id         uuid primary key default gen_random_uuid(),
  venue_id   uuid not null references public.venues (id) on delete cascade,
  name       text not null,
  format     public.football_format not null,
  surface    public.court_surface not null,
  is_covered boolean not null default false,
  is_active  boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (venue_id, name)
);
create index courts_venue_idx on public.courts (venue_id) where is_active;

-- Tarifas: weekday NULL = tarifa base para todos los días.
-- Una tarifa por día pisa a la base (se resuelve en court_price_for).
create table public.court_rates (
  id             uuid primary key default gen_random_uuid(),
  court_id       uuid not null references public.courts (id) on delete cascade,
  weekday        smallint check (weekday between 0 and 6),
  starts_at      time not null default '00:00',
  ends_at        time not null default '24:00',
  price_per_hour numeric(12,2) not null check (price_per_hour >= 0),
  created_at     timestamptz not null default now(),
  constraint court_rates_range check (starts_at < ends_at)
);
create unique index court_rates_unique on public.court_rates (court_id, coalesce(weekday, -1), starts_at);
create index court_rates_court_idx on public.court_rates (court_id);

-- Grilla habitual de apertura (varias franjas por día permitidas)
create table public.court_availability (
  id           uuid primary key default gen_random_uuid(),
  court_id     uuid not null references public.courts (id) on delete cascade,
  weekday      smallint not null check (weekday between 0 and 6),
  opens_at     time not null,
  closes_at    time not null,
  slot_minutes smallint not null default 60 check (slot_minutes between 30 and 180),
  unique (court_id, weekday, opens_at),
  constraint court_availability_range check (opens_at < closes_at)
);

-- Bloqueos excepcionales (feriados, mantenimiento): no pueden superponerse
create table public.court_blackouts (
  id         uuid primary key default gen_random_uuid(),
  court_id   uuid not null references public.courts (id) on delete cascade,
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  reason     text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint court_blackouts_range check (ends_at > starts_at),
  constraint court_blackouts_no_overlap exclude using gist (
    court_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  )
);
create index court_blackouts_court_idx on public.court_blackouts (court_id);

-- ---------- Reservas ----------
create table public.bookings (
  id                  uuid primary key default gen_random_uuid(),
  court_id            uuid not null references public.courts (id),
  profile_id          uuid not null references public.profiles (id),
  team_id             uuid references public.teams (id) on delete set null,
  starts_at           timestamptz not null,
  ends_at             timestamptz not null,
  status              public.booking_status not null default 'pending',
  price_total         numeric(12,2) not null default 0 check (price_total >= 0),
  currency            char(3) not null default 'ARS',
  notes               text,
  hold_expires_at     timestamptz,
  confirmed_at        timestamptz,
  cancelled_at        timestamptz,
  cancelled_by        uuid references public.profiles (id),
  cancellation_reason text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint bookings_range check (ends_at > starts_at),
  constraint bookings_min_duration check (ends_at - starts_at >= interval '30 minutes'),
  constraint bookings_hold_required check (status <> 'pending' or hold_expires_at is not null),
  -- Garantía dura anti double-booking: una cancha no puede tener dos
  -- reservas vigentes superpuestas, ni siquiera con concurrencia.
  constraint bookings_no_overlap exclude using gist (
    court_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('pending', 'confirmed'))
);
create index bookings_court_time_idx on public.bookings (court_id, starts_at);
create index bookings_profile_idx     on public.bookings (profile_id, starts_at desc);
create index bookings_team_idx        on public.bookings (team_id, starts_at desc) where team_id is not null;
create index bookings_hold_idx        on public.bookings (hold_expires_at) where status = 'pending';

-- ---------- Matchmaking ----------
create table public.challenges (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid not null references public.teams (id) on delete cascade,
  created_by   uuid not null references public.profiles (id),
  city_id      bigint not null references public.cities (id),
  window_start timestamptz not null,
  window_end   timestamptz not null,
  booking_id   uuid unique references public.bookings (id) on delete set null,
  split_cost   boolean not null default true,
  notes        text,
  status       public.challenge_status not null default 'open',
  expires_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint challenges_window check (window_end > window_start)
);
create index challenges_search_idx on public.challenges (city_id, window_start)
  where status in ('open', 'negotiating');
create index challenges_team_idx on public.challenges (team_id);

create table public.challenge_applications (
  id           uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  team_id      uuid not null references public.teams (id) on delete cascade,
  applied_by   uuid not null references public.profiles (id),
  message      text,
  status       public.application_status not null default 'pending',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (challenge_id, team_id)
);
-- Un solo postulante aceptado por desafío
create unique index applications_one_accepted on public.challenge_applications (challenge_id)
  where status = 'accepted';
create index applications_team_idx on public.challenge_applications (team_id);

create table public.matches (
  id           uuid primary key default gen_random_uuid(),
  challenge_id uuid unique references public.challenges (id) on delete set null,
  home_team_id uuid not null references public.teams (id),
  away_team_id uuid not null references public.teams (id),
  -- El horario y la cancha se derivan de la reserva (3FN, sin duplicar).
  booking_id   uuid not null unique references public.bookings (id),
  status       public.match_status not null default 'scheduled',
  home_score   smallint check (home_score >= 0),
  away_score   smallint check (away_score >= 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint matches_teams_differ check (home_team_id <> away_team_id)
);
create index matches_home_idx on public.matches (home_team_id);
create index matches_away_idx on public.matches (away_team_id);

-- ---------- updated_at ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.profiles              for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.teams                 for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.venues                for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.courts                for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.bookings              for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.challenges            for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.challenge_applications for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.matches               for each row execute function public.set_updated_at();

-- ---------- Alta automática de perfil ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    case
      when char_length(coalesce(new.raw_user_meta_data ->> 'full_name', '')) >= 2
        then left(new.raw_user_meta_data ->> 'full_name', 80)
      when char_length(split_part(coalesce(new.email, ''), '@', 1)) >= 2
        then left(split_part(coalesce(new.email, ''), '@', 1), 80)
      else 'Jugador'
    end,
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Anti-solape de franjas de apertura ----------
create or replace function public.validate_availability_block()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.court_availability a
    where a.court_id = new.court_id
      and a.weekday  = new.weekday
      and a.id <> new.id
      and new.opens_at < a.closes_at
      and new.closes_at > a.opens_at
  ) then
    raise exception 'Las franjas de apertura se superponen' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger validate_availability_block
before insert or update on public.court_availability
for each row execute function public.validate_availability_block();

-- ---------- Anti-solape de tarifas del mismo día/base ----------
create or replace function public.validate_rate_block()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.court_rates r
    where r.court_id = new.court_id
      and r.id <> new.id
      and r.weekday is not distinct from new.weekday
      and new.starts_at < r.ends_at
      and new.ends_at > r.starts_at
  ) then
    raise exception 'Las tarifas del mismo día se superponen' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger validate_rate_block
before insert or update on public.court_rates
for each row execute function public.validate_rate_block();
