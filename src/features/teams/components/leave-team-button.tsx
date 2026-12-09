"use client";

import { Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { leaveTeam } from "@/features/teams/actions";

export function LeaveTeamButton({
  teamId,
  teamName,
}: {
  teamId: string;
  teamName: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleLeave() {
    if (!window.confirm(`¿Salir de ${teamName}? Vas a dejar de ver sus reservas.`)) {
      return;
    }
    setPending(true);
    setError("");
    const result = await leaveTeam(teamId);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/equipos");
    router.refresh();
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={handleLeave}
        disabled={pending}
        className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line px-3 text-sm font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <LogOut className="size-4" aria-hidden />
        )}
        {pending ? "Saliendo..." : "Salir del equipo"}
      </button>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
