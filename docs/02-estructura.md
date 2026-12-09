# 02 · Estructura del proyecto

Arquitectura feature-based con dirección de dependencias explícita:

```
app (rutas) → features/*/actions | services → features/*/data → lib/supabase
```

- **UI** no conoce Supabase.
- **services** contiene reglas de negocio puras (sin Next ni Supabase).
- **data** es el único lugar con `.from()`, `.rpc()` y tipos generados.
- **actions** es el borde: valida con Zod, verifica sesión, llama al servicio y
  revalida. Las lecturas de Server Components pueden ir a `data/queries.ts`
  directamente.

```
timbo/
├── src/
│   ├── app/
│   │   ├── layout.tsx                      # metadata, tema, PWA
│   │   ├── page.tsx                        # redirect → /inicio
│   │   ├── globals.css                     # tokens + base Tailwind
│   │   ├── manifest.ts / icon.svg / apple-icon.png
│   │   ├── error.tsx / not-found.tsx
│   │   ├── (app)/                          # shell mobile + bottom nav
│   │   │   ├── layout.tsx / loading.tsx
│   │   │   ├── inicio/page.tsx
│   │   │   ├── canchas/page.tsx            # búsqueda por nombre + ciudad
│   │   │   ├── canchas/[slug]/page.tsx     # detalle + slots + reserva
│   │   │   ├── reservas/page.tsx
│   │   │   ├── reservas/[id]/page.tsx      # detalle, contacto, cancelación
│   │   │   ├── equipos/page.tsx
│   │   │   ├── equipos/[id]/page.tsx       # plantel, invitaciones, dorsales
│   │   │   ├── buscar-partido/page.tsx
│   │   │   ├── buscar-partido/[id]/page.tsx
│   │   │   ├── unirse/[token]/page.tsx
│   │   │   └── perfil/page.tsx
│   │   ├── panel/                          # shell + panel nav
│   │   │   ├── layout.tsx / loading.tsx
│   │   │   ├── page.tsx                    # agenda y alta de complejo
│   │   │   ├── canchas/page.tsx            # tarifas, grilla, bloqueos
│   │   │   ├── reservas/page.tsx
│   │   │   ├── equipo/page.tsx             # staff (lectura)
│   │   │   └── configuracion/page.tsx
│   │   ├── login/page.tsx / registro/page.tsx / onboarding/page.tsx
│   │   ├── auth/callback/route.ts          # PKCE (OAuth y confirmación)
│   │   └── auth/google/route.ts            # inicio de OAuth con Google
│   ├── features/
│   │   ├── auth/        actions.ts, components/, types.ts
│   │   ├── profile/     actions.ts, data/queries.ts, components/
│   │   ├── teams/       actions.ts, data/queries.ts, components/
│   │   ├── venues/      actions.ts, data/queries.ts, components/
│   │   ├── bookings/    actions.ts, data/queries.ts, components/
│   │   └── matchmaking/ actions.ts, data/queries.ts, components/
│   ├── components/
│   │   ├── ui/          Button, Input, Select, Card, Badge, Skeleton,
│   │   │                EmptyState, PageHeader, FormAlert, SubmitButton
│   │   ├── layout/      AppShell, PanelShell, TopBar, BottomNav, PanelNav,
│   │   │                ThemeToggle, SetupNotice
│   │   └── domain/      StatusBadge, CopyLinkButton
│   ├── core/
│   │   ├── auth/session.ts                 # getSessionUser / getCurrentProfile
│   │   ├── config/env.ts
│   │   ├── errors/                         # AppError + mensajes de negocio
│   │   ├── forms/form-state.ts             # useActionState
│   │   ├── result/result.ts
│   │   └── utils/                          # cn, format, datetime (AR)
│   ├── lib/supabase/
│   │   ├── client.ts                       # browser
│   │   ├── server.ts                       # RSC / actions
│   │   ├── proxy.ts                        # refresco de sesión (Next 16)
│   │   └── admin.ts                        # service_role, solo server
│   ├── proxy.ts                            # entrypoint del proxy de Next 16
│   └── types/database.types.ts             # generado: supabase gen types
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── config.toml
├── public/                                 # iconos PWA, og-image
├── docs/
├── .env.example
├── next.config.ts
├── postcss.config.mjs
├── tsconfig.json                           # strict + noUncheckedIndexedAccess
└── package.json
```

## Reglas de código

- `tsconfig` con `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`.
- Tipos de DB generados (`npm run db:types`); nunca escribir el tipo `Database` a mano.
- Server Actions: `"use server"` + Zod + `revalidatePath`; devolver `Result`, no lanzar al cliente.
- Un componente de `components/ui` no importa nada de `features/`.
- Un `features/*/data` no importa componentes.
- Fechas: `timestamptz` en DB, `Intl.DateTimeFormat('es-AR', { timeZone })` en UI.
- Dinero: `numeric` en DB, formateo `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })`.
- Mobile-first: targets de 44px, `dvh`, safe areas, bottom nav, sheets en vez de modales centrados.
