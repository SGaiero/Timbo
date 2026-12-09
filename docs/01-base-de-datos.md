# 01 · Base de datos

Los archivos ejecutables están en `supabase/migrations/`:

| Archivo | Contenido |
|---|---|
| `20261208000100_schema.sql` | Tipos, tablas, índices, exclusion constraints, triggers, alta de perfil |
| `20261208000200_rls.sql` | Helpers `security definer` + políticas RLS + revokes |
| `20261208000300_rpc.sql` | Casos de uso transaccionales (reservas, equipos, matchmaking) |
| `20261208000400_cron.sql` | Expiración de holds con `pg_cron` (opcional) |
| `20261208000500_grants.sql` | Privilegios base de tablas/sequences y defaults a futuro |
| `20261208000600_fix_available_slots.sql` | Fix: `available_slots` filtra por día de la semana |
| `20261208000700_schedule_holds.sql` | Habilita `pg_cron` y programa el job de holds |
| `20261208000800_harden_privileges.sql` | Revoca `TRUNCATE`/`REFERENCES`/`TRIGGER`/`MAINTAIN` a clientes |
| `20261208000900_anon_read_only.sql` | `anon` queda sólo lectura |
| `20261209000100_team_formation.sql` | Preset de formación + posición por jugador |
| `20261209000200_avatars.sql` | Bucket público `avatars` y políticas de Storage |
| `20261209000300_more_formations.sql` | CHECK de formación hasta cinco líneas (ej. 4-1-2-1-2) |
| `seed.sql` | Provincias y ciudades base de Argentina |

## Decisiones de modelado (3FN)

- **Roles por membresía, no por columna.** `team_members.member_role` y
  `venue_staff.staff_role` son la fuente de autorización. Un usuario puede ser
  capitán de un equipo y dueño de un complejo a la vez sin duplicar identidad.
- **Un solo capitán activo por equipo** (índice parcial único) y **un solo
  dueño por complejo**.
- **Precio como tabla** (`court_rates`), no como columna de `courts`: permite
  tarifa base (`weekday = null`) y tarifas por día/franja sin redundancia.
  `court_price_for(court, timestamp)` resuelve la tarifa aplicable.
- **Grilla habitual** (`court_availability`) separada de **bloqueos
  excepcionales** (`court_blackouts`). La disponibilidad se calcula, no se
  almacena.
- **`bookings.price_total` es un snapshot histórico** del precio al momento de
  reservar. Es la única desnormalización deliberada: si cambia la tarifa, la
  reserva no debe cambiar.
- **El formato pertenece al equipo** (`teams.format`) y al partido se deriva;
  no se repite en `challenges`. La cancha también tiene formato y el RPC de
  vinculación valida que coincidan.
- **`challenges.booking_id` reemplaza a `has_court`/`court_id`**: la cancha y el
  horario se derivan de la reserva. El desafío puede publicarse sin cancha y
  vincularla después. `window_start/end` es la franja buscada; al vincular se
  valida que la reserva caiga dentro.
- **`matches` no duplica horario ni cancha**: exige `booking_id` y todo se
  deriva de la reserva. Un partido sin cancha reservada no existe en el MVP.
- **La formación no crea una tabla nueva**: el sistema (`teams.formation_preset`)
  y el índice de posición (`team_members.formation_slot`) alcanzan porque un
  jugador ocupa una sola posición por equipo. El tablero se deriva del formato.
- **Avatares en Storage**, no como `bytea` en `profiles`: `avatar_url` guarda
  la URL pública del bucket `avatars`, con escritura limitada a la carpeta
  `auth.uid()`.
- Catálogos para datos abiertos (provincias, ciudades); `ENUM` para conjuntos
  cerrados y estables (formato, estado, superficie).

## Concurrencia: doble reserva imposible

Tres capas, de la más fuerte a la más débil:

1. **Exclusion constraint** (garantía de la base, incluso con escrituras
   concurrentes o bugs de aplicación):

```sql
alter table public.bookings
  add constraint bookings_no_overlap exclude using gist (
    court_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('pending', 'confirmed'));
```

2. **`FOR UPDATE` sobre la fila de `courts`** dentro de `create_booking`:
   serializa reservas de la misma cancha y permite devolver un error de negocio
   limpio antes del insert.
3. **Holds con vencimiento**: `pending` bloquea el horario 15 minutos
   (`hold_expires_at`); `expire_pending_bookings()` lo libera y cancela
   partidos/desafíos asociados. Se ejecuta por `pg_cron` o por un cron externo.

`court_blackouts` usa la misma estrategia de exclusión para evitar bloqueos
superpuestos, y `court_availability` valida solapes con trigger.

## RLS (resumen)

| Tabla | Lectura | Escritura |
|---|---|---|
| `profiles` | propio perfil o compañeros de equipo | solo el propio (`full_name`, `phone`, `avatar`, `city`) |
| `public_profiles` (vista) | cualquier autenticado: `id, full_name, avatar, city` | — |
| `teams` | autenticados | capitán; columnas limitadas por grant |
| `team_members` | miembros del equipo | capitán vía RLS; altas/bajas vía RPC |
| `venues`, `courts`, `court_rates` | públicos si el complejo está `active` | staff del complejo |
| `court_availability` | públicos si la cancha es pública | staff |
| `court_blackouts` | solo staff | staff |
| `bookings` | dueño, miembros del equipo o staff | **solo RPC** |
| `challenges` | autenticados | alta: capitán; cambios: RPC |
| `challenge_applications` | equipos involucrados | **solo RPC** |
| `matches` | equipos involucrados o staff | **solo RPC** |

Los helpers (`is_team_member`, `is_team_captain`, `is_venue_staff`,
`is_court_staff`, `shares_team_with`) son `security definer` con
`search_path = ''` para evitar recursión de políticas. Toda función `security
definer` valida `auth.uid()` y permisos antes de escribir.

**Privilegios base:** RLS no se evalúa si el rol no tiene `GRANT` sobre la
tabla. La migración `0005_grants.sql` replica los privilegios que Supabase
normalmente crea por defecto (`anon`, `authenticated`, `service_role`) y
reafirma los `REVOKE` de escritura sobre reservas/partidos/postulaciones. Sin
ese archivo, `authenticated` recibiría `permission denied` antes de llegar a la
política.

**Endurecimiento:** `TRUNCATE`, `REFERENCES`, `TRIGGER` y `MAINTAIN` **no** están
gobernados por RLS, por lo que se revocan de `anon`/`authenticated`
(`0008_tables`). Además `anon` queda sólo lectura (`0009`): la navegación pública
lee complejos/canchas/tarifas, pero no puede escribir nada. `pg_cron` se habilita
y el job `timbo-expire-holds` corre cada minuto (`0007`).

## RPCs principales

| RPC | Garantiza |
|---|---|
| `create_team` | equipo + capitán en una transacción |
| `join_team(token)` | invitación vigente, usos máximos, alta idempotente |
| `leave_team` | no deja al equipo sin capitán si hay más jugadores |
| `create_venue` | complejo + owner |
| `available_slots(court, date)` | huecos reales (ve reservas de todos) + precio |
| `create_booking` | grilla + bloqueo + tarifa + exclusión + hold |
| `confirm_booking` | staff confirma y sincroniza el partido |
| `cancel_booking` | dueño/capitán/staff; libera el slot |
| `attach_booking_to_challenge` | reserva del mismo equipo, formato y franja |
| `apply_to_challenge` | solo capitán, formato compatible, sin duplicados |
| `respond_application` | acepta una sola postulación y crea el partido |
| `cancel_challenge` | cancela y libera el hold pendiente |
| `expire_pending_bookings` | job de limpieza |

## Verificación ejecutada (contra el proyecto Supabase)

Las migraciones se aplicaron a un proyecto real (`sa-east`/`us-west`) y se
corrieron pruebas con `psycopg` simulando JWT de `anon` y `authenticated`:

| Prueba | Resultado |
|---|---|
| Doble reserva concurrente (2 tx, mismo slot) | 1 reserva creada, la otra rechazada con “Ese horario ya está reservado” |
| `EXCLUDE` saltando el RPC (insert directo) | `exclusion_violation` (barrera dura confirmada) |
| Hold vencido (`hold_expires_at` en el pasado + job) | reserva `expired`; el slot vuelve a `available_slots` |
| Cancelación | reserva `cancelled`; slot liberado |
| RLS de reservas | usuario ajeno ve 0 filas; dueño/staff ven la suya |
| `public_profiles` | `authenticated` lee; `anon` recibe `permission denied` |
| Catálogo público | `anon` lee `venues/courts/court_rates` activos; no ve `bookings` |
| Matchmaking completo | `attach` → `apply` → `respond(accept)` → `matched` + 1 `match` |
| Precio | tarifa base resuelta (`court_price_for = 20000`) |
| `available_slots` | 16 slots para una fecha (antes devolvía 112 por ignorar el día) |

> Nota: `create_venue` nace en `draft`. El dueño lo publica poniendo
> `status = 'active'` (permitido por la política de staff) y recién entonces
> aparece en búsqueda y acepta reservas. Si más adelante querés moderación,
> ese cambio se restringe a un rol de plataforma.

