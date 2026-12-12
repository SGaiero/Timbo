"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CreateChallengeForm } from "@/features/matchmaking/components/create-challenge-form";
import type { CityOption } from "@/features/profile/data/queries";

type TeamOption = { id: string; name: string; format: string };
type BookingOption = {
  id: string;
  teamId: string;
  teamName: string;
  courtName: string;
  venueName: string;
  venueCityId: number | null;
  startsAt: string;
  endsAt: string;
};

export function CreateChallengeDrawer({
  teams,
  cities,
  bookings = [],
  initialBookingId = "",
  defaultOpen = false,
}: {
  teams: TeamOption[];
  cities: CityOption[];
  bookings?: BookingOption[];
  initialBookingId?: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <Button type="button" size="sm" onClick={() => setOpen(true)}>
        <Plus className="size-3.5" aria-hidden />
        Publicar desafío
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Publicar desafío"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-lg flex-col border-l border-line bg-surface shadow-float">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Publicar desafío
                </h2>
                <p className="text-xs text-muted">
                  Vinculá una reserva o proponé día y horario.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar panel"
                className="grid size-8 place-items-center rounded-sm text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <CreateChallengeForm
                teams={teams}
                cities={cities}
                bookings={bookings}
                initialBookingId={initialBookingId}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
