"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-danger-soft text-danger">
        <TriangleAlert className="size-7" aria-hidden />
      </span>
      <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">
        Se nos fue la pelota
      </h1>
      <p className="mt-2 text-sm text-muted">
        Algo falló al cargar esta pantalla. Probá de nuevo; si sigue pasando,
        volvé al inicio.
      </p>
      {error.digest ? (
        <p className="mt-1 font-mono text-[11px] text-muted">
          Código: {error.digest}
        </p>
      ) : null}
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
        >
          <RotateCcw className="size-4" aria-hidden />
          Reintentar
        </button>
        <Link
          href="/inicio"
          className="inline-flex h-11 items-center rounded-md border border-line px-4 text-sm font-semibold"
        >
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
