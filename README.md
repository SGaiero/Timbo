# Timbo

PWA de fútbol amateur para Argentina. Conecta jugadores/capitanes con complejos
deportivos y rivales, con reservas sin doble booking.

## Stack

Next.js 16 (App Router) · TypeScript estricto · Tailwind v4 · Supabase
(PostgreSQL, Auth, RLS, RPC).

## Documentación

| Documento | Contenido |
|---|---|
| [01 · Base de datos](docs/01-base-de-datos.md) | Modelo 3FN, concurrencia, RLS, RPCs |
| [02 · Estructura](docs/02-estructura.md) | Árbol de carpetas y reglas de capas |
| [03 · Tema](docs/03-tema.md) | Design tokens negro/blanco/verde pasto |
| [04 · Flujos](docs/04-flujos.md) | Estados de reservas y matchmaking |
| [05 · Roadmap](docs/05-roadmap.md) | Plan de implementación del MVP |

## Artefactos

- `supabase/migrations/*.sql` — esquema, RLS, grants, RPCs y fixes aplicados.
- `supabase/seed.sql` — provincias (24) y ciudades (40).
- `src/app/globals.css` — tokens semánticos y base Tailwind v4.
- `src/types/database.types.ts` — tipos generados desde el esquema real.
- `src/features/*` — queries tipadas, server actions, componentes y páginas por
  dominio (`auth`, `profile`, `teams`, `venues`, `bookings`, `matchmaking`).

## Estado actual

La base ya está aplicada y verificada end-to-end: doble reserva concurrente
bloqueada, holds que expiran con job de `pg_cron` cada minuto, RLS aislada,
`anon` sólo lectura, matchmaking completo y catálogo público. Los tipos de
`src/types/database.types.ts` se generaron desde el esquema real.

La app Next.js está scaffoldeada y compila con `next build`:

| Ruta | Qué hace |
|---|---|
| `/inicio` | Home con accesos, próximos turnos, equipos y complejos |
| `/canchas` | Búsqueda de complejos publicados |
| `/canchas/[slug]` | Detalle, tarifas y selector de horarios con reserva |
| `/reservas` | Mis reservas (próximas e historial) con cancelación |
| `/reservas/[id]` | Detalle del turno: dirección, mapa, contacto y política |
| `/equipos`, `/equipos/[id]` | Equipos, modal de alta, plantel, formación y avatares |
| `/unirse/[token]` | Alta al equipo con link de invitación |
| `/buscar-partido`, `/buscar-partido/[id]` | Desafíos, postulaciones y partidos |
| `/panel` | Agenda del complejo y alta de complejo |
| `/panel/canchas` | Canchas, tarifas, grilla semanal y bloqueos |
| `/panel/reservas` | Reservas del complejo: confirmar, cerrar turno y WhatsApp |
| `/panel/equipo` | Staff con acceso al complejo (lectura) |
| `/panel/configuracion` | Datos, política de cancelación y publicación |
| `/login`, `/registro`, `/auth/callback` | Email + contraseña y acceso con Google |
| `/recuperar`, `/auth/reset` | Recuperación y cambio de contraseña |
| `/onboarding`, `/perfil` | Perfil y ciudad |

**Estado del entorno:** el registro y el login con email y contraseña funcionan
contra el proyecto remoto y las escrituras están habilitadas; el alta confirma
el email sola, sin esperar el mail. El acceso con Google requiere habilitar el
proveedor en Supabase (ver abajo), porque esa configuración no vive en la base.

El ciclo de una reserva ya se cierra: se aplica la ventana de cancelación del
complejo, el staff puede marcar “jugada” o “no vino”, y un job diario completa
los turnos viejos. Las notificaciones salen por Resend y quedan en una cola con
reintentos (`notification_queue`), más el cron diario de recordatorios y resumen
de agenda.

## Puesta en marcha

```bash
npm install
npm run dev
```

Variables mínimas (`.env.local`):

```
NEXT_PUBLIC_SUPABASE_URL=https://<proyecto>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=          # publishable/anon key del proyecto
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SUPABASE_SERVICE_ROLE_KEY=              # server-only; o SUPABASE_SECRET_KEY (llave nueva)
CRON_SECRET=                            # protege /api/cron/daily
RESEND_API_KEY=                         # opcional en dev, requerido en prod
EMAIL_FROM="Timbo <no-reply@timbo.app>" # remitente verificado en Resend
```

Aplicar migraciones y regenerar tipos contra el proyecto remoto:

```bash
set -a; . ./.env.db; set +a                         # SUPABASE_DB_URL (gitignored)
supabase db push --remote="$SUPABASE_DB_URL"

supabase gen types typescript --remote="$SUPABASE_DB_URL" --schema public \
  > src/types/database.types.ts
```

Chequeos:

```bash
npm run typecheck
npm run build
```

### Autenticación

La app usa **email + contraseña** como método principal y **Google OAuth** como
alternativa. No hay magic links.

**Supabase Auth → URL Configuration**

- Site URL: `http://localhost:3000` en desarrollo y el dominio real en
  producción.
- Redirect URLs: agregar `http://localhost:3000/auth/callback` (y el equivalente
  de producción). El callback intercambia el código PKCE y vuelve a `next`.

**Email y contraseña**

- Registro en `/registro`: nombre, email, contraseña y confirmación.
- Login en `/login`: email y contraseña.
- El alta confirma el email al instante desde la base
  (`supabase/migrations/20261209000400_autoconfirm_signup.sql`): un trigger
  `before insert on auth.users` completa `email_confirmed_at`, así el registro
  devuelve sesión sin depender del SMTP (que en el plan free está limitado a
  pocos mails por hora).
- **Tradeoff:** en el MVP no se verifica la propiedad del email. Si más
  adelante querés exigir verificación, borrá el trigger
  `auto_confirm_email_signup`, activá “Confirm email” en
  **Authentication → Sign In / Providers → Email** y configurá SMTP propio
  (Resend, Brevo, etc.).

**Recuperación de contraseña**

- `/recuperar` pide el email y Supabase manda el link de recovery; el callback
  abre `/auth/reset` para elegir la contraseña nueva.
- El link usa el SMTP de Supabase Auth, no Resend. Para producción configurá
  SMTP propio en **Authentication → Emails** (el plan free limita los envíos
  por hora). También podés cambiar la contraseña desde `/perfil`.

**Google**

1. Crear credenciales OAuth en Google Cloud Console (tipo “Web application”).
2. En Supabase: **Authentication → Sign In / Providers → Google**, pegar
   Client ID y Client Secret.
3. Agregar como redirect URI autorizada en Google:
   `https://<project-ref>.supabase.co/auth/v1/callback`.
4. En Supabase → URL Configuration, agregar `/auth/callback` del sitio.

Mientras el proveedor esté deshabilitado, el botón “Continuar con Google”
muestra un aviso claro en `/login?error=google`.

### Notificaciones y jobs

Los emails se encolan en `notification_queue` y se envían con Resend. Sin
`RESEND_API_KEY` en desarrollo el contenido se imprime en consola; en producción
queda en cola con reintentos. **La cola y el cron necesitan la llave secreta de
Supabase** (`SUPABASE_SERVICE_ROLE_KEY` o, con la nomenclatura nueva,
`SUPABASE_SECRET_KEY`): sin esa clave la app funciona pero no manda ni encola
avisos. Los disparadores son:

- Reserva creada: aviso al jugador y al staff del complejo.
- Reserva confirmada o cancelada: aviso a la contraparte.
- Recordatorio 24–48 h antes del turno.
- Resumen de agenda del día para cada complejo.

El job diario se ejecuta con Vercel Cron (`vercel.json`, 07:00 ART) y también se
puede correr a mano:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  http://localhost:3000/api/cron/daily
```

El staff de un complejo también puede hacer clic en “WhatsApp” desde una reserva
para coordinar (link `wa.me`; no requiere API de Meta).

### Acceso demo (solo desarrollo)

Con el server de desarrollo levantado, en `/login` o `/registro` aparece el
atajo **“Entrar como demo”** si están definidas `DEMO_EMAIL` y `DEMO_PASSWORD`
en `.env.local`. También se puede abrir directo:

```
http://localhost:3000/dev/entrar
```

El usuario demo viene con un equipo de 6 jugadores (con avatares y formación
1-2-1), un complejo publicado con una cancha y una reserva confirmada para
probar toda la app sin depender del email. La ruta `/dev/entrar` devuelve 404
en producción, o si faltan las credenciales demo. Antes de lanzar, borrá o
rotá la contraseña de ese usuario en el proyecto real.

> El usuario demo y sus compañeros viven en la base remota de desarrollo.
> **Borrarlos o cambiar la contraseña antes de publicar el proyecto.**

## Principios

- Mobile-first, targets de 44px, safe areas, bottom navigation.
- La base de datos es la última línea de defensa: constraints y RLS antes que
  validaciones de UI.
- La UI no habla con Supabase; pasa por `data` → `services` → `actions`.
- Un solo archivo de tokens para re-tematizar toda la app.
- Errores de negocio en español se muestran tal cual; el resto se resume.
# Timbo
