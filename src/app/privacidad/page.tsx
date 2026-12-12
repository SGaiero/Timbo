import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de Privacidad",
};

export default function PrivacyPage() {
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
          Política de Privacidad
        </h1>
        <p className="text-xs text-muted">
          Ley 25.326 de Protección de Datos Personales · Argentina
        </p>
      </header>

      <div className="space-y-5 text-sm leading-relaxed text-foreground-secondary">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            1. Datos que recopilamos
          </h2>
          <p>
            Guardamos únicamente los datos necesarios para operar Timbo: nombre,
            email, ciudad, avatar opcional y teléfono de contacto (cuando lo
            cargás para coordinar reservas o equipos).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            2. Uso y visibilidad de la información
          </h2>
          <p>
            Tu teléfono nunca se publica en listados abiertos: solo se comparte
            con el complejo donde realizaste una reserva vigente para que puedan
            coordinar por WhatsApp o teléfono. Tu nombre y avatar son visibles
            para tus compañeros de equipo y capitanes involucrados en un desafío.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            3. Derechos de acceso, rectificación y supresión
          </h2>
          <p>
            En cumplimiento de la Ley 25.326, podés actualizar tus datos o
            eliminar tu cuenta de forma directa desde{" "}
            <Link href="/perfil" className="text-accent underline">
              Mi perfil
            </Link>
            . La Agencia de Acceso a la Información Pública es el órgano de
            control de la Ley 25.326 en la República Argentina.
          </p>
        </section>
      </div>
    </main>
  );
}
