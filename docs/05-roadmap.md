# 05 · Hoja de ruta MVP

Criterio de orden: **primero la transacción que genera valor (reservar), después
la red social (matchmaking)**. Sin reservas confiables no hay producto; el
matchmaking multiplica el valor una vez que hay canchas y equipos.

## Estado de implementación (dic 2026)

| Fase | Estado | Notas |
|---|---|---|
| 0 · Fundaciones | ✅ Hecha | Next 16 + TS estricto + Tailwind v4, tokens, UI base, auth email + contraseña y Google, `proxy.ts`, PWA (manifest + icono) |
| 1 · Identidad deportiva | ✅ Hecha | Perfil, equipos, invitaciones con link (con revocación) y dorsales editables |
| 2 · Oferta de canchas | 🟡 Parcial | Alta/publicación, canchas, tarifas, grilla y bloqueos; búsqueda sólo por nombre (falta filtro ciudad/formato/precio) y gestión de staff desde UI |
| 3 · Reservas | ✅ Hecha | Hold 15 min, `EXCLUDE`, confirmación, cancelación, auto-confirm, expiración por `pg_cron` |
| 4 · Matchmaking | ✅ Casi completa | Desafíos, postulaciones, aceptación con partido y vinculación de reserva; falta filtro por zona y datos de contacto post-aceptación |
| 5 · PWA y operación | ⏳ Pendiente | Service worker/offline, notificaciones, analítica, legales |
| 6 · Post-MVP | ⏳ Pendiente | Pagos, reputación, chat, torneos |

**Bloqueo actual:** falta cargar `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `.env.local`
para probar login y escrituras contra el proyecto real. La app compila y las
páginas de lectura degradan con aviso de configuración.

## Fase 0 · Fundaciones (≈1 semana)

- Next.js App Router + TypeScript estricto + Tailwind v4.
- Tokens de `globals.css`, layout base, `components/ui` mínimos (Button, Input,
  Sheet, Badge, Card, EmptyState, Skeleton).
- Supabase local, migraciones aplicadas, `supabase gen types`.
- Auth (email + contraseña y Google), `proxy.ts` de refresco de sesión, `public_profiles`.
- Zod, `Result`, manejo de errores, CI (lint + typecheck + tests).
- PWA mínima: manifest, iconos, theme-color, `100dvh`, safe areas.

**Salida:** login, onboarding y home vacía funcionando en mobile y desktop.

## Fase 1 · Identidad deportiva (≈1.5 semanas)

- Perfil (nombre, teléfono, ciudad, avatar).
- Crear equipo (`create_team`), plantel, dorsales.
- Invitaciones: link `/invite/[token]`, `join_team`, revocar/expirar.
- Roles de capitán y reglas de salida (`leave_team`).
- Selector de ciudad (catálogo seed).

**Salida:** un capitán crea un equipo y suma amigos con un link. RLS probada
con dos usuarios reales.

## Fase 2 · Oferta de canchas (≈2 semanas)

- Alta de complejo (`create_venue`, nace en `draft`) y staff.
- Publicación del complejo (`draft → active`) para aparecer en búsqueda.
- CRUD de canchas (formato, superficie, techada, activa).
- Tarifas (`court_rates`): base + override por día/franja.
- Grilla semanal (`court_availability`) y bloqueos (`court_blackouts`).
- Búsqueda pública: ciudad, fecha, formato, superficie, precio.
- `available_slots` + selector de horarios mobile-first.

**Salida:** un complejo carga su predio y un jugador ve horarios y precios
reales sin poder reservar todavía.

## Fase 3 · Reservas (≈2 semanas) — núcleo

- `create_booking` con hold de 15 min y exclusion constraint.
- Confirmación/rechazo desde el panel del complejo; `auto_confirm`.
- “Mis reservas” (jugador) y agenda diaria/semanal (complejo).
- Cancelación y liberación de slot.
- Job de expiración (`pg_cron` o route handler con secreto).
- Pruebas de concurrencia y RLS; mensajes de error de negocio.
- Métricas: reservas creadas, confirmadas, canceladas, tiempo de confirmación.

**Salida:** dos usuarios no pueden reservar el mismo turno, ni siquiera con
clicks simultáneos. El complejo opera su agenda desde el celular.

## Fase 4 · Matchmaking (≈2 semanas)

- Publicar desafío (zona, franja, formato del equipo, dividir gastos).
- Listado/filtros de desafíos abiertos.
- Postulaciones y aceptación (una sola) con creación de partido.
- Camino A (cancha propia) y camino B (buscar cancha).
- “Mis partidos” y detalle con datos de contacto.
- Cancelaciones en cascada y expiración.

**Salida:** dos equipos cierran un partido con cancha confirmada desde la app.

## Fase 5 · PWA y operación (≈1.5 semanas)

- Instalable (Serwist), shell offline, caché de catálogo.
- Notificaciones: email transaccional (Resend) y push web (VAPID) para
  “reserva por confirmar”, “desafío aceptado”, “partido cancelado”.
- Recordatorios 24 h antes.
- Analítica de producto (PostHog o similar) y errores (Sentry).
- Legales Argentina: términos, privacidad, arrepentimiento, datos personales.
- Accesibilidad AA y auditoría Lighthouse mobile.

**Salida:** MVP lanzable con métricas y notificaciones básicas.

## Fase 6 · Post-MVP (orden sugerido)

1. **Seña / pago online** (Mercado Pago) y política de reembolso.
2. **Reputación**: puntualidad, asistencia, fair play; historial de resultados.
3. **Chat interno** o contacto mediado (evitar exponer teléfonos).
4. **Torneos y ligas** (fixtures, tablas, sedes).
5. **Sustitutos / jugadores libres** (“busco jugador”).
6. **Panel admin** de plataforma (moderación, métricas, soporte).
7. **Recomendaciones** por zona/horario y repetición de reservas.

## Orden de construcción dentro de cada fase

1. Migración + RPC + pruebas SQL (la regla vive en la base).
2. `data/` tipado + `services/` + Zod.
3. Server Action.
4. UI mobile-first + estados vacíos/error/loading.
5. E2E del flujo completo.

## No hacer todavía

- Chat, pagos, torneos, estadísticas, ratings, multi-sucursal, i18n.
- Microservicios, Redis, colas: el volumen inicial no lo justifica.
- Modelar disponibilidad como filas pre-generadas: se calcula con
  `available_slots` y la exclusion constraint protege la escritura.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Complejos que no confirman reservas | `auto_confirm`, hold corto, recordatorios y métricas de respuesta |
| Doble reserva por race condition | exclusion constraint + `FOR UPDATE` + test de concurrencia |
| Zonas horarias / DST | `timestamptz` + `venues.timezone`; Argentina sin DST pero el modelo lo soporta |
| Datos de contacto expuestos | RLS + `public_profiles` sin teléfono + contacto mediado post-MVP |
| Precio desactualizado | snapshot `price_total` en la reserva |
| Baja oferta inicial | arrancar en 1–2 ciudades y sumar complejos manualmente |

## Definition of Done del MVP

- Un capitán crea equipo e invita jugadores.
- Un complejo carga canchas, tarifas y grilla.
- Un jugador reserva, el complejo confirma y ambos ven el turno.
- Dos reservas simultáneas del mismo turno: una falla.
- Un equipo publica un desafío, otro postula y se crea el partido.
- Todo funciona en mobile, instalable como PWA, con RLS verificada.
