import { Clock, LogOut, ShieldX } from "lucide-react";
import Link from "next/link";
import type * as React from "react";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/layout/brand-logo";
import { PanelShell } from "@/components/layout/panel-shell";
import { getCurrentProfile, getSessionUser } from "@/core/auth/session";
import { signOut } from "@/features/auth/actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const [user, profile] = await Promise.all([
    getSessionUser(),
    getCurrentProfile(),
  ]);
  if (!user || !profile) redirect("/login?next=/panel");
  if (profile.accountType !== "venue" && !profile.isAdmin) {
    redirect("/inicio");
  }

  const approval = user.user_metadata?.venue_approval as
    | "pending"
    | "approved"
    | "rejected"
    | undefined;
  const requestedVenue = user.user_metadata?.requested_venue as
    | { name?: string; address?: string }
    | undefined;

  if (!profile.isAdmin && (approval === "pending" || approval === "rejected")) {
    const isRejected = approval === "rejected";
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12">
        <div className="mb-6 flex items-center">
          <BrandLogo size="md" />
        </div>

        <div className="space-y-4 rounded-lg border border-line bg-surface p-6">
          <div className="flex items-center gap-2.5">
            <span
              className={
                isRejected
                  ? "grid size-8 place-items-center rounded-md bg-danger-soft text-danger"
                  : "grid size-8 place-items-center rounded-md bg-warning-soft text-warning"
              }
            >
              {isRejected ? (
                <ShieldX className="size-4" aria-hidden />
              ) : (
                <Clock className="size-4" aria-hidden />
              )}
            </span>
            <div>
              <h1 className="text-base font-semibold text-foreground">
                {isRejected
                  ? "Solicitud no aprobada"
                  : "Solicitud en revisión"}
              </h1>
              <p className="text-xs text-muted">
                {isRejected
                  ? "No pudimos habilitar la cuenta de complejo."
                  : "Estamos revisando los datos de tu complejo."}
              </p>
            </div>
          </div>

          {requestedVenue?.name ? (
            <div className="rounded-md border border-line bg-surface-sunken px-3 py-2.5 text-xs">
              <p className="font-medium text-foreground">{requestedVenue.name}</p>
              {requestedVenue.address ? (
                <p className="text-muted">{requestedVenue.address}</p>
              ) : null}
            </div>
          ) : null}

          <p className="text-xs leading-relaxed text-muted">
            {isRejected
              ? "Si creés que hubo un error, escribinos para revisarlo."
              : "Apenas aprobemos tu cuenta vas a poder entrar al panel para cargar tus canchas, horarios y cobros."}
          </p>

          <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
            <Link
              href="/canchas"
              className="text-xs font-medium text-muted hover:text-foreground"
            >
              Ver canchas públicas
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-xs font-medium text-foreground hover:border-line-strong hover:bg-surface-raised"
              >
                <LogOut className="size-3.5" aria-hidden />
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  return <PanelShell>{children}</PanelShell>;
}
