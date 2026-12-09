import { MapPin } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent">
        <MapPin className="size-7" aria-hidden />
      </span>
      <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">
        No encontramos esta página
      </h1>
      <p className="mt-2 text-sm text-muted">
        Puede que el complejo, equipo o desafío ya no exista o no tengas permiso
        para verlo.
      </p>
      <Link
        href="/inicio"
        className="mt-5 inline-flex h-11 items-center rounded-md bg-accent px-5 text-sm font-semibold text-accent-contrast"
      >
        Volver al inicio
      </Link>
    </main>
  );
}
