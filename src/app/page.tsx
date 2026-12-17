import { ArrowRight, Building2, CalendarCheck, Swords, Wallet } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NativeRootRedirect } from "@/components/layout/native-root-redirect";
import { getCurrentProfile, homeFor } from "@/core/auth/session";

export default async function RootPage() {
  const profile = await getCurrentProfile();
  if (profile) {
    redirect(homeFor(profile.accountType));
  }

  const cookieStore = await cookies();
  if (cookieStore.get("timbo_native")?.value === "1") {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-canvas text-foreground">
      <NativeRootRedirect />
      <header className="border-b border-line bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="font-display text-2xl font-bold tracking-tight text-foreground"
          >
            Timbo<span className="text-accent">.</span>
          </Link>

          <nav className="flex items-center gap-3 text-xs font-medium">
            <Link
              href="/canchas"
              className="hidden text-muted transition-colors hover:text-foreground sm:inline-block"
            >
              Canchas
            </Link>
            <Link
              href="/buscar-partido"
              className="hidden text-muted transition-colors hover:text-foreground sm:inline-block"
            >
              Buscar partido
            </Link>
            <Link
              href="/login"
              className="rounded-md px-3 py-1.5 text-foreground-secondary transition-colors hover:bg-surface-raised hover:text-foreground"
            >
              Entrar
            </Link>
            <Link
              href="/registro"
              className="inline-flex h-8 items-center rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
            >
              Crear cuenta
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <section className="max-w-2xl space-y-5">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[11px] font-medium text-muted">
            <span className="size-1.5 rounded-full bg-accent" />
            Reservas online y partidos 50/50
          </p>

          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Reservá cancha en segundos.{" "}
            <span className="text-accent">Jugá sin vueltas.</span>
          </h1>

          <p className="text-base leading-relaxed text-foreground-secondary">
            Elegí horario disponible, pagá tu seña o el turno entero con Mercado Pago y
            armá partido con rival dividiendo la cancha 50/50. Si tenés un complejo,
            manejá tu agenda, turnos fijos y caja desde un solo lugar.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/canchas"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-5 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
            >
              Ver canchas disponibles
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/registro?tipo=venue"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-surface px-5 text-sm font-semibold text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
            >
              <Building2 className="size-4 text-accent" aria-hidden />
              Sumar mi complejo
            </Link>
          </div>
        </section>

        <section className="mt-16 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-surface p-5">
            <CalendarCheck className="size-5 text-accent" aria-hidden />
            <h2 className="mt-3 text-sm font-semibold text-foreground">
              Disponibilidad real al instante
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Consultá horarios libres por cancha, confirmá en el acto y olvidate de
              esperar respuestas por WhatsApp.
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <Swords className="size-5 text-accent" aria-hidden />
            <h2 className="mt-3 text-sm font-semibold text-foreground">
              Partidos 50/50 con rival
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              ¿Te falta rival? Reservá pagando tu mitad y otro equipo completa la suya
              antes del partido.
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <Wallet className="size-5 text-accent" aria-hidden />
            <h2 className="mt-3 text-sm font-semibold text-foreground">
              Panel para complejos sin comisiones ocultas
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Cobros directo a tu Mercado Pago, señas configurables, turnos fijos
              semanales y control de caja diaria.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
