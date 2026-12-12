"use client";

import { useState } from "react";
import { useActionState } from "react";
import { CalendarCheck, Swords } from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { formatDateTime } from "@/core/utils/format";
import { isoToArgentinaInput } from "@/core/utils/datetime";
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
  const [teamId, setTeamId] = useState(initialBooking?.teamId ?? "");
  const [cityId, setCityId] = useState(
    initialBooking?.venueCityId ? String(initialBooking.venueCityId) : "",
  );
  const [windowStart, setWindowStart] = useState(
    initialBooking ? isoToArgentinaInput(initialBooking.startsAt) : "",
  );
  const [windowEnd, setWindowEnd] = useState(
    initialBooking ? isoToArgentinaInput(initialBooking.endsAt) : "",
  );
  const selectedBooking = bookings.find((booking) => booking.id === bookingId);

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
            <option value="">Cancha a definir (franja tentativa)</option>
            {bookings.map((booking) => (
              <option key={booking.id} value={booking.id}>
                {formatDateTime(booking.startsAt)} · {booking.venueName} ·{" "}
                {booking.courtName}
              </option>
            ))}
          </Select>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <CalendarCheck className="size-3.5 shrink-0" aria-hidden />
            {selectedBooking
              ? "La fecha, hora y ciudad se toman de la reserva."
              : "Podés vincular una reserva existente o publicar sin cancha y definirla después."}
          </p>
        </div>
      ) : null}

      {bookingId ? <input type="hidden" name="bookingId" value={bookingId} /> : null}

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
            Elegí la ciudad del partido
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

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-foreground-secondary">
          ¿Quién puede verlo?
        </legend>
        <label className="flex cursor-pointer items-start gap-2 rounded-sm border border-line px-3 py-2 text-sm">
          <input
            type="radio"
            name="visibility"
            value="public"
            defaultChecked
            className="mt-0.5 size-4 accent-[var(--accent-primary)]"
          />
          <span>
            <span className="font-medium">Público</span>
            <span className="block text-xs text-muted">
              Aparece en “Buscar partido” para que cualquier equipo se postule.
            </span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 rounded-sm border border-line px-3 py-2 text-sm">
          <input
            type="radio"
            name="visibility"
            value="private"
            className="mt-0.5 size-4 accent-[var(--accent-primary)]"
          />
          <span>
            <span className="font-medium">Privado</span>
            <span className="block text-xs text-muted">
              No aparece en la lista pública. Invitá al rival desde la app.
            </span>
          </span>
        </label>
      </fieldset>

      <label className="flex items-center gap-2 text-sm text-foreground-secondary">
        <input
          type="checkbox"
          name="splitCost"
          defaultChecked
          className="size-4 accent-[var(--accent-primary)]"
        />
        Dividir el costo de la cancha entre los dos equipos
      </label>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="challenge-notes">Notas (opcional)</Label>
        <Textarea
          id="challenge-notes"
          name="notes"
          maxLength={400}
          placeholder="Nivel, barrio, si llevan pecheras..."
        />
      </div>

      <FormAlert status={state.status} message={state.message} />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          label={bookingId ? "Publicar con esta cancha" : "Publicar desafío"}
          pendingLabel="Publicando..."
        />
        {bookingId ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-success">
            <CalendarCheck className="size-3.5" aria-hidden />
            Reserva vinculada automáticamente
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Swords className="size-3.5" aria-hidden />
            Después podés vincular la cancha desde el detalle.
          </span>
        )}
      </div>
    </form>
  );
}
