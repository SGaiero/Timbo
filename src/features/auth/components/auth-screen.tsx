import Link from "next/link";
import type * as React from "react";
import { BrandLogo } from "@/components/layout/brand-logo";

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
      <Link href="/inicio" className="mb-6 flex items-center self-start">
        <BrandLogo size="md" />
      </Link>

      <div className="rounded-lg border border-line bg-surface p-6">
        <div className="mb-5 space-y-1">
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>

        {children}
      </div>

      {process.env.NODE_ENV !== "production" &&
      process.env.DEMO_EMAIL &&
      process.env.DEMO_PASSWORD ? (
        <p className="mt-4 rounded-lg border border-dashed border-line px-3 py-2 text-center text-xs text-muted">
          Modo desarrollo ·{" "}
          <a href="/dev/entrar" className="font-semibold text-accent hover:underline">
            Entrar como demo
          </a>
        </p>
      ) : null}

      <p className="mt-6 text-center text-[11px] text-muted">
        Al continuar aceptás las reglas de la cancha: respeto, puntualidad y buena
        onda.
      </p>
    </main>
  );
}
