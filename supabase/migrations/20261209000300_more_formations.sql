-- ============================================================
-- Timbo · 0012 · Formaciones de cinco líneas
-- ============================================================
-- El rombo 4-1-2-1-2 (y otros sistemas modernos) tiene cinco números.
-- Ampliamos el CHECK de team_formation para aceptar de 2 a 5 líneas.

alter table public.teams
  drop constraint if exists teams_formation_preset_check;

alter table public.teams
  add constraint teams_formation_preset_check
    check (formation_preset ~ '^[0-9](-[0-9]){1,4}$');
