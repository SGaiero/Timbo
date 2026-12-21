-- ============================================================
-- Torneos y ligas administrados por complejos
-- Formatos: eliminación directa (knockout) y liga (round-robin)
-- Inscripción manual/gratuita (aprobación del complejo)
-- ============================================================

create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  name text not null,
  description text,
  format public.football_format not null default 'f5',
  tournament_type text not null check (tournament_type in ('knockout', 'league')),
  status text not null default 'open'
    check (status in ('draft', 'open', 'in_progress', 'completed', 'cancelled')),
  max_teams integer not null default 8 check (max_teams >= 2 and max_teams <= 64),
  entry_fee integer not null default 0 check (entry_fee >= 0),
  prize_description text,
  starts_on date,
  ends_on date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tournament_teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  registered_by uuid references public.profiles(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  seed integer,
  created_at timestamptz not null default now(),
  unique (tournament_id, team_id)
);

create table if not exists public.tournament_matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  round integer not null check (round >= 1),
  match_order integer not null default 0,
  home_team_id uuid references public.teams(id) on delete set null,
  away_team_id uuid references public.teams(id) on delete set null,
  home_score integer check (home_score is null or home_score >= 0),
  away_score integer check (away_score is null or away_score >= 0),
  winner_team_id uuid references public.teams(id) on delete set null,
  next_match_id uuid references public.tournament_matches(id) on delete set null,
  next_match_slot text check (next_match_slot is null or next_match_slot in ('home', 'away')),
  court_id uuid references public.courts(id) on delete set null,
  scheduled_at timestamptz,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'played', 'bye')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tournaments_venue on public.tournaments (venue_id);
create index if not exists idx_tournaments_status on public.tournaments (status);
create index if not exists idx_tournament_teams_tournament on public.tournament_teams (tournament_id);
create index if not exists idx_tournament_teams_team on public.tournament_teams (team_id);
create index if not exists idx_tournament_matches_tournament on public.tournament_matches (tournament_id, round, match_order);

-- Triggers updated_at (reusa helper existente si está)
drop trigger if exists trg_tournaments_updated_at on public.tournaments;
create trigger trg_tournaments_updated_at
  before update on public.tournaments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tournament_matches_updated_at on public.tournament_matches;
create trigger trg_tournament_matches_updated_at
  before update on public.tournament_matches
  for each row execute function public.set_updated_at();

-- RLS
alter table public.tournaments enable row level security;
alter table public.tournament_teams enable row level security;
alter table public.tournament_matches enable row level security;

-- tournaments
drop policy if exists tournaments_select on public.tournaments;
create policy tournaments_select on public.tournaments
  for select using (
    status <> 'draft' or public.is_venue_staff(venue_id)
  );

drop policy if exists tournaments_insert_staff on public.tournaments;
create policy tournaments_insert_staff on public.tournaments
  for insert with check (public.is_venue_staff(venue_id));

drop policy if exists tournaments_update_staff on public.tournaments;
create policy tournaments_update_staff on public.tournaments
  for update using (public.is_venue_staff(venue_id))
  with check (public.is_venue_staff(venue_id));

drop policy if exists tournaments_delete_staff on public.tournaments;
create policy tournaments_delete_staff on public.tournaments
  for delete using (public.is_venue_staff(venue_id));

-- tournament_teams
drop policy if exists tournament_teams_select on public.tournament_teams;
create policy tournament_teams_select on public.tournament_teams
  for select using (
    status = 'approved'
    or public.is_team_captain(team_id)
    or registered_by = auth.uid()
    or exists (
      select 1 from public.tournaments t
      where t.id = tournament_teams.tournament_id
        and public.is_venue_staff(t.venue_id)
    )
  );

drop policy if exists tournament_teams_insert_captain on public.tournament_teams;
create policy tournament_teams_insert_captain on public.tournament_teams
  for insert with check (
    public.is_team_captain(team_id)
    and exists (
      select 1 from public.tournaments t
      where t.id = tournament_teams.tournament_id
        and t.status = 'open'
    )
  );

drop policy if exists tournament_teams_update_staff on public.tournament_teams;
create policy tournament_teams_update_staff on public.tournament_teams
  for update using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_teams.tournament_id
        and public.is_venue_staff(t.venue_id)
    )
  );

drop policy if exists tournament_teams_delete on public.tournament_teams;
create policy tournament_teams_delete on public.tournament_teams
  for delete using (
    (status = 'pending' and public.is_team_captain(team_id))
    or exists (
      select 1 from public.tournaments t
      where t.id = tournament_teams.tournament_id
        and public.is_venue_staff(t.venue_id)
    )
  );

-- tournament_matches
drop policy if exists tournament_matches_select on public.tournament_matches;
create policy tournament_matches_select on public.tournament_matches
  for select using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_matches.tournament_id
        and (t.status <> 'draft' or public.is_venue_staff(t.venue_id))
    )
  );

drop policy if exists tournament_matches_write_staff on public.tournament_matches;
create policy tournament_matches_write_staff on public.tournament_matches
  for all using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_matches.tournament_id
        and public.is_venue_staff(t.venue_id)
    )
  )
  with check (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_matches.tournament_id
        and public.is_venue_staff(t.venue_id)
    )
  );

grant select on public.tournaments, public.tournament_teams, public.tournament_matches to anon, authenticated;
grant insert, update, delete on public.tournaments, public.tournament_teams, public.tournament_matches to authenticated;
