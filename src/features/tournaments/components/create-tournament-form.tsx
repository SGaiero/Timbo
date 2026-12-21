"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  createTournament,
  type TournamentActionState,
} from "@/features/tournaments/actions";

const initialState: TournamentActionState = { status: "idle", message: "" };

export function CreateTournamentForm({
  venues,
}: {
  venues: Array<{ id: string; name: string }>;
}) {
  const [state, formAction] = useActionState(createTournament, initialState);

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-xl border border-line bg-surface p-4 sm:p-5"
    >
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-foreground">Crear torneo</h2>
        <p className="text-xs text-muted">
          Los equipos se postulan desde la app y vos aprobás quién entra.
        </p>
      </div>

      {venues.length > 1 ? (
        <div className="space-y-1.5">
          <Label htmlFor="venueId">Complejo</Label>
          <Select id="venueId" name="venueId" required defaultValue={venues[0]?.id}>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </Select>
        </div>
      ) : (
        <input type="hidden" name="venueId" value={venues[0]?.id ?? ""} />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="name">Nombre del torneo</Label>
          <Input
            id="name"
            name="name"
            required
            placeholder="Copa Verano F5"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tournamentType">Modalidad</Label>
          <Select id="tournamentType" name="tournamentType" defaultValue="knockout">
            <option value="knockout">Eliminación directa (llave)</option>
            <option value="league">Liga (todos contra todos)</option>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="format">Formato</Label>
          <Select id="format" name="format" defaultValue="f5">
            <option value="f5">Fútbol 5</option>
            <option value="f7">Fútbol 7</option>
            <option value="f8">Fútbol 8</option>
            <option value="f11">Fútbol 11</option>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="maxTeams">Cupo de equipos</Label>
          <Input
            id="maxTeams"
            name="maxTeams"
            type="number"
            min={2}
            max={64}
            defaultValue={8}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="entryFee">Inscripción informativa (ARS)</Label>
          <Input
            id="entryFee"
            name="entryFee"
            type="number"
            min={0}
            defaultValue={0}
            placeholder="0 = gratis"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="startsOn">Fecha de inicio</Label>
          <Input id="startsOn" name="startsOn" type="date" />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="endsOn">Fecha de cierre</Label>
          <Input id="endsOn" name="endsOn" type="date" />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="prizeDescription">Premio (opcional)</Label>
          <Input
            id="prizeDescription"
            name="prizeDescription"
            placeholder="Ej: Trofeo + 100% de la recaudación"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="description">Reglas o descripción (opcional)</Label>
          <Textarea
            id="description"
            name="description"
            rows={3}
            placeholder="Duración de partidos, horarios, detalles de inscripción..."
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="status">Publicación</Label>
          <Select id="status" name="status" defaultValue="open">
            <option value="open">Abrir inscripción ahora</option>
            <option value="draft">Guardar como borrador</option>
          </Select>
        </div>
      </div>

      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Crear torneo" pendingLabel="Creando..." />
    </form>
  );
}
