"use client";

import { Check, Loader2, Pencil, Plus, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { updateFormation } from "@/features/teams/actions";
import {
  FORMATIONS,
  findFormation,
  type FormationRole,
  type TeamFormat,
} from "@/features/teams/formations";

export type BoardMember = {
  profileId: string;
  fullName: string;
  avatarUrl: string | null;
  jerseyNumber: number | null;
  formationSlot: number | null;
};

type Props = {
  teamId: string;
  format: TeamFormat;
  preset: string | null;
  members: BoardMember[];
  isCaptain: boolean;
};

const ROLE_LABEL: Record<FormationRole, string> = {
  ARQ: "Arquero",
  DEF: "Defensor",
  MED: "Mediocampista",
  DEL: "Delantero",
};

function draftFromMembers(
  format: TeamFormat,
  preset: string | null,
  members: BoardMember[],
): Record<number, string> {
  const formation = findFormation(format, preset);
  if (!preset || preset !== formation.id) return {};

  const draft: Record<number, string> = {};
  for (const member of members) {
    if (
      member.formationSlot !== null &&
      member.formationSlot >= 0 &&
      member.formationSlot < formation.slots.length
    ) {
      draft[member.formationSlot] = member.profileId;
    }
  }
  return draft;
}

/** Acomodo visual para que el tablero no arranque vacío. */
function autoAssign(
  slotCount: number,
  members: BoardMember[],
  base: Record<number, string>,
): Record<number, string> {
  const next = { ...base };
  const used = new Set(Object.values(next));
  let slot = 0;

  for (const member of members) {
    if (used.has(member.profileId)) continue;
    while (slot < slotCount && next[slot] !== undefined) slot += 1;
    if (slot >= slotCount) break;
    next[slot] = member.profileId;
    used.add(member.profileId);
    slot += 1;
  }

  return next;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function MemberAvatar({
  member,
  size = "md",
}: {
  member: BoardMember;
  size?: "sm" | "md";
}) {
  const box = size === "md" ? "size-11 sm:size-12" : "size-7";
  return (
    <span
      className={`relative grid ${box} shrink-0 place-items-center rounded-full border-2 border-white/70 bg-black/40 shadow-md`}
    >
      {member.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={member.avatarUrl}
          alt=""
          className="absolute inset-0 size-full rounded-full object-cover"
        />
      ) : (
        <span className="text-[10px] font-black text-white">
          {initials(member.fullName)}
        </span>
      )}
      {member.jerseyNumber ? (
        <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-accent text-[9px] font-black text-accent-contrast">
          {member.jerseyNumber}
        </span>
      ) : null}
    </span>
  );
}

export function TeamFormationBoard({
  teamId,
  format,
  preset,
  members,
  isCaptain,
}: Props) {
  const router = useRouter();
  const presets = FORMATIONS[format];
  const initialFormation = findFormation(format, preset);

  const initialAssignments = useMemo(
    () =>
      preset
        ? draftFromMembers(format, preset, members)
        : autoAssign(initialFormation.slots.length, members, {}),
    [format, preset, members, initialFormation.slots.length],
  );

  const [editing, setEditing] = useState(false);
  const [presetId, setPresetId] = useState(initialFormation.id);
  const [assignments, setAssignments] =
    useState<Record<number, string>>(initialAssignments);
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    tone: "error" | "success";
    text: string;
  } | null>(null);

  const formation = findFormation(format, presetId);
  const memberById = useMemo(
    () => new Map(members.map((member) => [member.profileId, member])),
    [members],
  );
  const assignedProfiles = new Set(Object.values(assignments));
  const bench = members.filter((member) => !assignedProfiles.has(member.profileId));

  function positionLabel(slotIndex: number) {
    const slot = formation.slots[slotIndex];
    return slot ? ROLE_LABEL[slot.role] : "Posición";
  }

  function startEditing() {
    setEditing(true);
    setMessage(null);
  }

  function cancelEditing() {
    setPresetId(initialFormation.id);
    setAssignments(initialAssignments);
    setPickerSlot(null);
    setEditing(false);
    setMessage(null);
  }

  function changePreset(nextPresetId: string) {
    if (nextPresetId === presetId) return;
    if (
      Object.keys(assignments).length > 0 &&
      !window.confirm(
        "Cambiar la formación reasigna las posiciones. ¿Continuar?",
      )
    ) {
      return;
    }
    const nextFormation = findFormation(format, nextPresetId);
    setPresetId(nextPresetId);
    setAssignments(autoAssign(nextFormation.slots.length, members, {}));
    setPickerSlot(null);
  }

  function place(slotIndex: number, profileId: string | null) {
    setAssignments((current) => {
      const next = { ...current };
      for (const key of Object.keys(next)) {
        if (next[Number(key)] === profileId) delete next[Number(key)];
      }
      if (profileId) next[slotIndex] = profileId;
      else delete next[slotIndex];
      return next;
    });
    setPickerSlot(null);
  }

  async function save() {
    setPending(true);
    setMessage(null);

    const payload = Object.entries(assignments).map(([slot, profileId]) => ({
      slot: Number(slot),
      profileId,
    }));

    const result = await updateFormation(teamId, presetId, payload);
    setPending(false);

    if (!result.ok) {
      setMessage({ tone: "error", text: result.error });
      return;
    }

    setEditing(false);
    setMessage({ tone: "success", text: "Formación guardada." });
    router.refresh();
  }

  return (
    <section className="rounded-lg border border-line bg-surface p-4 shadow-card">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight">Formación</h2>
          {editing ? (
            <label className="flex items-center gap-2 text-xs text-muted">
              Sistema
              <Select
                value={presetId}
                onChange={(event) => changePreset(event.target.value)}
                aria-label="Sistema de juego"
                className="h-9 w-36 text-xs"
              >
                {presets.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.id}
                  </option>
                ))}
              </Select>
            </label>
          ) : (
            <p className="text-xs text-muted">
              Formación {formation.id} · arriba atacás, abajo defendés
            </p>
          )}
        </div>

        {isCaptain && !editing ? (
          <Button variant="secondary" size="sm" onClick={startEditing}>
            <Pencil className="size-3.5" aria-hidden />
            Editar
          </Button>
        ) : null}
      </div>

      <div
        className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-xl border-2 border-emerald-900/60 shadow-inner"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0 40px, transparent 40px 80px), radial-gradient(circle at 50% 12%, #1d7a42, #0b3d21 72%)",
        }}
      >
        <div className="pointer-events-none absolute inset-3 rounded-md border-2 border-white/25">
          <div className="absolute inset-x-0 top-1/2 border-t-2 border-white/25" />
          <div className="absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/25" />
          <div className="absolute left-1/2 top-0 h-9 w-28 -translate-x-1/2 border-x-2 border-b-2 border-white/25" />
          <div className="absolute bottom-0 left-1/2 h-9 w-28 -translate-x-1/2 border-x-2 border-t-2 border-white/25" />
        </div>

        {formation.slots.map((slot, index) => {
          const member = memberById.get(assignments[index] ?? "");
          const content = (
            <>
              {member ? (
                <MemberAvatar member={member} />
              ) : (
                <span className="grid size-11 place-items-center rounded-full border-2 border-dashed border-white/40 bg-black/20 text-white/70 sm:size-12">
                  {editing ? (
                    <Plus className="size-4" aria-hidden />
                  ) : (
                    <span className="text-[9px] font-bold">{slot.role}</span>
                  )}
                </span>
              )}
              <span
                className={`mt-1 w-full truncate text-center text-[10px] font-semibold leading-tight drop-shadow ${
                  member ? "text-white" : "text-white/65"
                }`}
              >
                {member ? member.fullName : editing ? slot.role : "Libre"}
              </span>
            </>
          );

          return editing ? (
            <button
              key={index}
              type="button"
              onClick={() => setPickerSlot(index)}
              className="absolute flex w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-lg p-1 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:w-16"
              style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
              aria-label={
                member
                  ? `Cambiar a ${member.fullName} de ${ROLE_LABEL[slot.role]}`
                  : `Asignar ${ROLE_LABEL[slot.role]}`
              }
            >
              {content}
            </button>
          ) : (
            <div
              key={index}
              className="absolute flex w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center p-1 sm:w-16"
              style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
            >
              {content}
            </div>
          );
        })}
      </div>

      {editing || bench.length > 0 ? (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            {editing ? "Suplentes" : "Fuera del once"}
          </p>
          {bench.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {bench.map((member) => (
                <li
                  key={member.profileId}
                  className="flex items-center gap-2 rounded-full border border-line bg-surface-sunken py-1 pl-1 pr-2.5"
                >
                  <MemberAvatar member={member} size="sm" />
                  <span className="max-w-32 truncate text-xs font-medium">
                    {member.fullName}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-xs text-muted">
              Todos los jugadores están en el tablero.
            </p>
          )}
        </div>
      ) : null}

      {editing ? (
        <div className="mt-4 flex gap-2">
          <Button onClick={save} disabled={pending} className="flex-1">
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Save className="size-4" aria-hidden />
            )}
            {pending ? "Guardando..." : "Guardar formación"}
          </Button>
          <Button variant="secondary" onClick={cancelEditing} disabled={pending}>
            Cancelar
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-center text-[11px] text-muted">
          {isCaptain
            ? "Tocá Editar para mover jugadores y cambiar el sistema."
            : "La formación la administra el capitán del equipo."}
        </p>
      )}

      {message ? (
        <p
          role="status"
          className={`mt-3 rounded-sm px-3 py-2 text-xs ${
            message.tone === "error"
              ? "bg-danger-soft text-danger"
              : "bg-success-soft text-success"
          }`}
        >
          {message.text}
        </p>
      ) : null}

      {pickerSlot !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Elegir jugador"
          className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setPickerSlot(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-line bg-surface p-4 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Elegir jugador</p>
                <p className="text-xs text-muted">{positionLabel(pickerSlot)}</p>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                aria-label="Cerrar"
                className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {assignments[pickerSlot] ? (
                <li>
                  <button
                    type="button"
                    onClick={() => place(pickerSlot, null)}
                    className="w-full rounded-md px-3 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-danger-soft"
                  >
                    Vaciar posición
                  </button>
                </li>
              ) : null}

              {members.map((member) => {
                const currentSlot = Object.entries(assignments).find(
                  ([, profileId]) => profileId === member.profileId,
                )?.[0];
                const selected = assignments[pickerSlot] === member.profileId;

                return (
                  <li key={member.profileId}>
                    <button
                      type="button"
                      onClick={() => place(pickerSlot, member.profileId)}
                      className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-surface-raised"
                    >
                      <MemberAvatar member={member} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {member.fullName}
                        </span>
                        <span className="block text-xs text-muted">
                          {currentSlot !== undefined
                            ? `En ${positionLabel(Number(currentSlot))}`
                            : "Suplente"}
                        </span>
                      </span>
                      {selected ? (
                        <Check className="size-4 shrink-0 text-accent" aria-hidden />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}
