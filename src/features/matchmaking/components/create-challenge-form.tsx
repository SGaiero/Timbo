"use client";

import { useActionState, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { isoToArgentinaInput } from "@/core/utils/datetime";
import { formatDateTime } from "@/core/utils/format";
import { createChallenge } from "@/features/matchmaking/actions";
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

export function CreateChallengeForm({
  teams,
  cities,
  bookings = [],
  initialBookingId = "",
}: {
  teams: TeamOption[];
  cities: CityOption[];
  bookings?: BookingOption[];
  initialBookingId?: string;
}) {
  const [state, formAction] = useActionState(createChallenge, initialFormState);
  const initialBooking = bookings.find(
    (booking) => booking.id === initialBookingId,
  );
  const [bookingId, setBookingId] = useState(initialBooking?.id ?? "");
  const [teamId, setTeamId] = useState(initialBooking?.teamId ?? teams[0]?.id ?? "");
  const [cityId, setCityId] = useState(
    initialBooking?.venueCityId ? String(initialBooking.venueCityId) : "",
  );
  const [windowStart, setWindowStart] = useState(
    initialBooking ? isoToArgentinaInput(initialBooking.startsAt) : "",
  );
  const [windowEnd, setWindowEnd] = useState(
    initialBooking ? isoToArgentinaInput(initialBooking.endsAt) : "",
  );
  const [visibility, setVisibility] = useState<"public" | "private">("public");

  function chooseBooking(id: string) {
    setBookingId(id);
    const booking = bookings.find((option) => option.id === id);
    if (!booking) return;
    setTeamId(booking.teamId);
    if (booking.venueCityId) setCityId(String(booking.venueCityId));
    setWindowStart(isoToArgentinaInput(booking.startsAt));
    setWindowEnd(isoToArgentinaInput(booking.endsAt));
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {bookings.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="challenge-booking">Cancha</Label>
          <Select
            id="challenge-booking"
            value={bookingId}
            onChange={(event) => chooseBooking(event.target.value)}
          >
            <option value="">Cancha a definir</option>
            {bookings.map((booking) => (
              <option key={booking.id} value={booking.id}>
                {formatDateTime(booking.startsAt)} · {booking.venueName} ·{" "}
                {booking.courtName}
              </option>
            ))}
          </Select>
        </div>
      ) : null}

      {bookingId ? <input type="hidden" name="bookingId" value={bookingId} /> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="challenge-team">Equipo</Label>
          <Select
            id="challenge-team"
            name="teamId"
            required
            value={teamId}
            disabled={Boolean(bookingId)}
            onChange={(event) => setTeamId(event.target.value)}
          >
            <option value="" disabled>
              Elegí tu equipo
            </option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name} · {team.format.toUpperCase()}
              </option>
            ))}
          </Select>
          {bookingId ? (
            <input type="hidden" name="teamId" value={teamId} />
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="challenge-city">Ciudad</Label>
          <Select
            id="challenge-city"
            name="cityId"
            required
            value={cityId}
            disabled={Boolean(bookingId)}
            onChange={(event) => setCityId(event.target.value)}
          >
            <option value="" disabled>
              Elegí la ciudad
            </option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.label}
              </option>
            ))}
          </Select>
          {bookingId ? (
            <input type="hidden" name="cityId" value={cityId} />
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="challenge-start">Desde</Label>
          <Input
            id="challenge-start"
            name="windowStart"
            type="datetime-local"
            required
            value={windowStart}
            readOnly={Boolean(bookingId)}
            onChange={(event) => setWindowStart(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="challenge-end">Hasta</Label>
          <Input
            id="challenge-end"
            name="windowEnd"
            type="datetime-local"
            required
            value={windowEnd}
            readOnly={Boolean(bookingId)}
            onChange={(event) => setWindowEnd(event.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Visibilidad</Label>
        <input type="hidden" name="visibility" value={visibility} />
        <div className="grid grid-cols-2 gap-1 rounded-sm border border-line bg-surface-sunken p-1">
          <button
            type="button"
            onClick={() => setVisibility("public")}
            className={
              visibility === "public"
                ? "rounded-xs bg-surface-raised py-1.5 text-xs font-semibold text-foreground shadow-sm"
                : "rounded-xs py-1.5 text-xs font-medium text-muted hover:text-foreground"
            }
          >
            Público
          </button>
          <button
            type="button"
            onClick={() => setVisibility("private")}
            className={
              visibility === "private"
                ? "rounded-xs bg-surface-raised py-1.5 text-xs font-semibold text-foreground shadow-sm"
                : "rounded-xs py-1.5 text-xs font-medium text-muted hover:text-foreground"
            }
          >
            Privado (por invitación)
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs font-medium text-foreground-secondary">
        <input
          type="checkbox"
          name="splitCost"
          defaultChecked
          className="size-4 accent-accent"
        />
        Dividir el costo de la cancha
      </label>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="challenge-notes">Notas (opcional)</Label>
        <Textarea
          id="challenge-notes"
          name="notes"
          maxLength={400}
          placeholder="Nivel, zona, pecheras..."
        />
      </div>

      <FormAlert status={state.status} message={state.message} />
      <SubmitButton
        label={bookingId ? "Publicar con esta cancha" : "Publicar desafío"}
        pendingLabel="Publicando..."
      />
    </form>
  );
}
