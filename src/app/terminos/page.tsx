import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Términos y Condiciones",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 md:px-6">
      <Link
        href="/inicio"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Volver a Timbo
      </Link>

      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Legales
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
          Términos y Condiciones de Uso
        </h1>
        <p className="text-xs text-muted">Última actualización: diciembre 2026</p>
      </header>

      <div className="space-y-5 text-sm leading-relaxed text-foreground-secondary">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            1. Objeto de la plataforma
          </h2>
          <p>
            Timbo conecta jugadores y capitanes de equipos de fútbol amateur con
            complejos deportivos en la República Argentina para consultar
            disponibilidad, gestionar reservas de turnos y coordinar partidos.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            2. Reservas y cancelaciones
          </h2>
          <p>
            Las reservas están sujetas a la disponibilidad publicada por cada
            complejo y a su política de cancelación sin cargo (expresada en horas
            previas al turno). Una reserva pendiente sin confirmación automática
            mantiene un bloqueo temporal de 15 minutos hasta que el complejo la
            confirme o expire.
          </p>
          <p>
            La prestación efectiva de la cancha, las condiciones del predio y el
            cobro del turno son responsabilidad exclusiva del complejo deportivo.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            3. Cuentas y uso responsable
          </h2>
          <p>
            Cada usuario se compromete a brindar datos reales de contacto y a no
            realizar reservas ficticias ni bloquear horarios sin intención de uso.
            Timbo podrá suspender cuentas que incumplan estas reglas o generen
            inasistencias reiteradas.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            4. Baja de cuenta y privacidad
          </h2>
          <p>
            Podés solicitar la eliminación de tu cuenta en cualquier momento
            desde la sección <Link href="/perfil" className="text-accent underline">Mi perfil</Link>.
            El tratamiento de tus datos se rige por nuestra{" "}
            <Link href="/privacidad" className="text-accent underline">
              Política de Privacidad
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
