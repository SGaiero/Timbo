-- ============================================================
-- Timbo · 0009 · anon es sólo lectura
-- ============================================================
-- El rol anónimo existe para navegar la oferta pública (complejos, canchas,
-- tarifas, disponibilidad). Toda escritura requiere sesión y pasa por RPC, así
-- que anon no necesita INSERT/UPDATE/DELETE en ninguna tabla.

revoke insert, update, delete on all tables in schema public from anon;

alter default privileges in schema public
  revoke insert, update, delete on tables from anon;
