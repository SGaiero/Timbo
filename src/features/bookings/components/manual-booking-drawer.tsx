"use client";

import { CalendarPlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ManualBookingForm } from "@/features/bookings/components/manual-booking-form";

type CourtOption = {
  id: string;
  name: string;
  format: string;
};

export function ManualBookingDrawer({
  courts,
  defaultDate,
  minDate,
  defaultOpen = false,
}: {
  courts: CourtOption[];
  defaultDate: string;
  minDate: string;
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
        <CalendarPlus className="size-3.5" aria-hidden />
        Cargar reserva
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Cargar reserva manual"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-xl flex-col border-l border-line bg-surface shadow-float">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Cargar reserva manual
                </h2>
                <p className="text-xs text-muted">
                  Anotá turnos tomados por WhatsApp, teléfono o mostrador.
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
              <ManualBookingForm
                courts={courts}
                defaultDate={defaultDate}
                minDate={minDate}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
