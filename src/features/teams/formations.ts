import type { Database } from "@/types/database.types";

export type TeamFormat = Database["public"]["Enums"]["football_format"];

export type FormationRole = "ARQ" | "DEF" | "MED" | "DEL";

export type FormationSlot = {
  x: number;
  y: number;
  role: FormationRole;
};

export type FormationPreset = {
  id: string;
  label: string;
  slots: FormationSlot[];
};

type Line = { count: number; role: FormationRole };

/**
 * Altura de cada línea, de defensa a ataque. El arquero va fijo abajo (y 90).
 * Soportamos hasta cinco líneas (ej. el rombo 4-1-2-1-2).
 */
const Y_POSITIONS: Record<number, number[]> = {
  1: [46],
  2: [66, 28],
  3: [72, 48, 24],
  4: [74, 56, 37, 18],
  5: [76, 62, 47, 31, 15],
};

function buildPreset(id: string, lines: Line[]): FormationPreset {
  const yPositions = Y_POSITIONS[lines.length] ?? [];
  const slots: FormationSlot[] = [{ x: 50, y: 90, role: "ARQ" }];

  lines.forEach((line, lineIndex) => {
    const y = yPositions[lineIndex] ?? 50;
    for (let index = 0; index < line.count; index += 1) {
      slots.push({
        x: ((index + 1) * 100) / (line.count + 1),
        y,
        role: line.role,
      });
    }
  });

  return { id, label: id, slots };
}

/**
 * Sistemas por formato, ordenados de los más usados a los menos. Cada id suma
 * los jugadores de campo del formato (sin contar el arquero). El índice de cada
 * slot es lo que se guarda en team_members.formation_slot.
 */
export const FORMATIONS: Record<TeamFormat, FormationPreset[]> = {
  f5: [
    buildPreset("1-2-1", [
      { count: 1, role: "DEF" },
      { count: 2, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("2-2", [
      { count: 2, role: "DEF" },
      { count: 2, role: "DEL" },
    ]),
    buildPreset("3-1", [
      { count: 3, role: "DEF" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("1-3", [
      { count: 1, role: "DEF" },
      { count: 3, role: "DEL" },
    ]),
    buildPreset("2-1-1", [
      { count: 2, role: "DEF" },
      { count: 1, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
  ],
  f7: [
    buildPreset("2-3-1", [
      { count: 2, role: "DEF" },
      { count: 3, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("3-2-1", [
      { count: 3, role: "DEF" },
      { count: 2, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("2-2-2", [
      { count: 2, role: "DEF" },
      { count: 2, role: "MED" },
      { count: 2, role: "DEL" },
    ]),
    buildPreset("3-1-2", [
      { count: 3, role: "DEF" },
      { count: 1, role: "MED" },
      { count: 2, role: "DEL" },
    ]),
    buildPreset("1-3-2", [
      { count: 1, role: "DEF" },
      { count: 3, role: "MED" },
      { count: 2, role: "DEL" },
    ]),
  ],
  f8: [
    buildPreset("3-3-1", [
      { count: 3, role: "DEF" },
      { count: 3, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("2-3-2", [
      { count: 2, role: "DEF" },
      { count: 3, role: "MED" },
      { count: 2, role: "DEL" },
    ]),
    buildPreset("3-2-2", [
      { count: 3, role: "DEF" },
      { count: 2, role: "MED" },
      { count: 2, role: "DEL" },
    ]),
    buildPreset("2-4-1", [
      { count: 2, role: "DEF" },
      { count: 4, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("4-2-1", [
      { count: 4, role: "DEF" },
      { count: 2, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("3-1-3", [
      { count: 3, role: "DEF" },
      { count: 1, role: "MED" },
      { count: 3, role: "DEL" },
    ]),
  ],
  f11: [
    buildPreset("4-4-2", [
      { count: 4, role: "DEF" },
      { count: 4, role: "MED" },
      { count: 2, role: "DEL" },
    ]),
    buildPreset("4-3-3", [
      { count: 4, role: "DEF" },
      { count: 3, role: "MED" },
      { count: 3, role: "DEL" },
    ]),
    buildPreset("4-2-3-1", [
      { count: 4, role: "DEF" },
      { count: 2, role: "MED" },
      { count: 3, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("3-5-2", [
      { count: 3, role: "DEF" },
      { count: 5, role: "MED" },
      { count: 2, role: "DEL" },
    ]),
    buildPreset("4-1-4-1", [
      { count: 4, role: "DEF" },
      { count: 1, role: "MED" },
      { count: 4, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("3-4-3", [
      { count: 3, role: "DEF" },
      { count: 4, role: "MED" },
      { count: 3, role: "DEL" },
    ]),
    buildPreset("5-3-2", [
      { count: 5, role: "DEF" },
      { count: 3, role: "MED" },
      { count: 2, role: "DEL" },
    ]),
    buildPreset("4-5-1", [
      { count: 4, role: "DEF" },
      { count: 5, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("3-4-2-1", [
      { count: 3, role: "DEF" },
      { count: 4, role: "MED" },
      { count: 2, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
    buildPreset("4-1-2-1-2", [
      { count: 4, role: "DEF" },
      { count: 1, role: "MED" },
      { count: 2, role: "MED" },
      { count: 1, role: "MED" },
      { count: 2, role: "DEL" },
    ]),
    buildPreset("5-4-1", [
      { count: 5, role: "DEF" },
      { count: 4, role: "MED" },
      { count: 1, role: "DEL" },
    ]),
  ],
};

export function findFormation(
  format: TeamFormat,
  presetId: string | null | undefined,
): FormationPreset {
  const presets = FORMATIONS[format];
  return presets.find((preset) => preset.id === presetId) ?? presets[0]!;
}
