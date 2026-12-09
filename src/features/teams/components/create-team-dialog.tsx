"use client";

import { Plus, X } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import type { CityOption } from "@/features/profile/data/queries";
import { CreateTeamForm } from "@/features/teams/components/create-team-form";

export function CreateTeamDialog({ cities }: { cities: CityOption[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <Button onClick={() => dialogRef.current?.showModal()}>
        <Plus className="size-4" aria-hidden />
        Crear equipo
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby="create-team-title"
        className="m-auto w-[min(92vw,30rem)] rounded-xl border border-line bg-surface p-0 text-foreground shadow-xl backdrop:bg-background/80 backdrop:backdrop-blur-sm"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-line p-4">
            <div>
              <h2
                id="create-team-title"
                className="font-display text-lg font-bold tracking-tight"
              >
                Crear equipo
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Nombre, formato y ciudad. Después invitás al plantel.
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Cerrar"
              className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div className="overflow-y-auto p-4">
            <CreateTeamForm cities={cities} />
          </div>
        </div>
      </dialog>
    </>
  );
}
