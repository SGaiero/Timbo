-- ============================================================
-- Timbo · 0010 · Formación del equipo
-- ============================================================
-- El capitán elige un preset (ej. 1-2-1 para f5) y asigna a cada jugador
-- una posición del tablero. El preset vive en el equipo y la posición en la
-- membresía, así que se mantiene 3FN y no hace falta una tabla de lineup.

alter table public.teams
  add column if not exists formation_preset text
    check (formation_preset ~ '^[0-9](-[0-9]){1,3}$');

alter table public.team_members
  add column if not exists formation_slot smallint
    check (formation_slot between 0 and 10);

create index if not exists team_members_formation_idx
  on public.team_members (team_id, formation_slot)
  where formation_slot is not null;

-- El capitán ya puede actualizar team_members; falta habilitar la columna
-- nueva en el grant por columnas de teams.
grant update (formation_preset) on public.teams to authenticated;
