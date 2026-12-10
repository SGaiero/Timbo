import Link from "next/link";
import type * as React from "react";

export function AuthScreen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Link href="/inicio" className="mb-8 flex items-center gap-2 self-start">
        <span className="grid size-9 place-items-center rounded-full bg-accent text-base font-black text-accent-contrast">
          T
        </span>
        <span className="text-lg font-semibold tracking-tight">Timbo</span>
      </Link>

      <div className="mb-6 space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>

      {children}

      {process.env.NODE_ENV !== "production" &&
      process.env.DEMO_EMAIL &&
      process.env.DEMO_PASSWORD ? (
        <p className="mt-4 rounded-sm border border-dashed border-line px-3 py-2 text-center text-xs text-muted">
          Modo desarrollo ·{" "}
          <a href="/dev/entrar" className="font-semibold text-accent hover:underline">
            Entrar como demo
          </a>
        </p>
      ) : null}

      <p className="mt-8 text-center text-xs text-muted">
        Al continuar aceptás las reglas de la cancha: respeto, puntualidad y buena
        onda.
      </p>
    </main>
  );
}
