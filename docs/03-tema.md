# 03 · Tema y design tokens

Implementación: `src/app/globals.css` (Tailwind v4, CSS-first). No hay
`tailwind.config.ts` de colores: **los colores viven en variables CSS
semánticas** y se mapean a utilidades con `@theme inline`.

## Paleta

| Rol | Oscuro (default) | Claro | Uso |
|---|---|---|---|
| Fondo | `#070807` | `#F7F8F5` | base de la app |
| Superficie | `#0F110F` | `#FFFFFF` | cards, listas |
| Superficie elevada | `#171A17` | `#FFFFFF` | sheets, menús |
| Texto | `#F4F6F3` | `#0A0C09` | títulos y cuerpo |
| Texto muted | `#8C948B` | `#626B5F` | metadatos (AA) |
| Acento (verde pasto) | `#22C55E` | `#15803D` | CTAs, foco, activo |
| Éxito | `#4ADE80` | `#15803D` | confirmada, pagada |
| Warning | `#FBBF24` | `#B45309` | pendiente, atención |
| Danger | `#F87171` | `#DC2626` | cancelada, error |

Decisiones:

- **Dark-first** ("noche de cancha"): mejor contraste percibido en uso nocturno
  (la mayoría de las reservas y partidos amateur se coordinan de noche).
  `data-theme="light"` cambia todo sin tocar componentes.
- El **acento no se usa como color de texto pequeño en claro**: para texto
  normal usar `text-accent-active` (verde más oscuro, AA).
- El botón de acento oscuro usa **texto casi negro** (`text-accent-contrast`),
  no blanco: el verde brillante con blanco no cumple AA.
- Los estados nunca se comunican solo por color: siempre ícono + etiqueta.

## Uso en componentes

```tsx
<main className="min-h-dvh bg-background pb-safe text-foreground">
  <section className="rounded-lg border border-line bg-surface p-4 shadow-card">
    <p className="text-sm text-muted">Cancha 3 · Fútbol 7 · Sintético</p>
    <h2 className="mt-1 text-lg font-semibold tracking-tight">
      Hoy 21:00 – 22:00
    </h2>

    <button className="mt-4 min-touch w-full rounded-md bg-accent px-4
                       font-semibold text-accent-contrast
                       transition-colors hover:bg-accent-hover
                       active:bg-accent-active">
      Reservar
    </button>

    <span className="mt-3 inline-flex items-center gap-1.5 rounded-full
                     bg-success-soft px-2.5 py-1 text-xs font-medium text-success">
      <CheckIcon className="size-3.5" /> Confirmada
    </span>
  </section>
</main>
```

Tokens disponibles como utilidades:

| Token | Utilidades |
|---|---|
| `--bg-primary` | `bg-background` |
| `--bg-surface` | `bg-surface` |
| `--bg-elevated` | `bg-surface-raised` |
| `--bg-inset` | `bg-surface-sunken` |
| `--text-primary` | `text-foreground` |
| `--text-secondary` | `text-foreground-secondary` |
| `--text-muted` | `text-muted` |
| `--border-subtle` | `border-line` |
| `--border-strong` | `border-line-strong` |
| `--accent-primary` | `bg-accent`, `text-accent`, `border-accent` |
| `--accent-hover/active` | `hover:bg-accent-hover`, `active:bg-accent-active` |
| `--accent-soft` | `bg-accent-soft` |
| `--accent-contrast` | `text-accent-contrast` |
| `--status-*` | `text-success`, `bg-danger-soft`, ... |
| `--focus-ring` | `ring-ring` / focus global |

Extra: `rounded-xs|sm|md|lg|xl|2xl`, `shadow-card|float`,
`font-sans|display|mono`, `ease-snappy`, `pb-safe`, `pt-safe`, `min-touch`.

## Cambiar de tema

```tsx
// app/layout.tsx
<html lang="es-AR" data-theme="dark" suppressHydrationWarning>
```

```ts
// toggle simple, persistido
document.documentElement.dataset.theme =
  document.documentElement.dataset.theme === "dark" ? "light" : "dark";
```

Para re-marcar la app entera (por ejemplo, verde azulado), se editan solo las
variables de `:root` / `[data-theme="light"]`. Ningún componente cambia.

## Tipografía y ritmo

- `next/font` Geist (`--font-geist-sans`) + Geist Mono para precios/horarios.
- Jerarquía: `text-2xl font-semibold tracking-tight` (título de pantalla),
  `text-base` cuerpo, `text-sm text-muted` metadata, `text-xs` badges.
- Números tabulares (`tabular-nums`) en precios y horas.
- Radios: 10px inputs, 14–20px cards, `full` para filtros y badges.
- Espaciado en múltiplos de 4px; secciones de 16–24px.
- Movimiento 150–250ms con `ease-snappy`; respeta `prefers-reduced-motion`.
