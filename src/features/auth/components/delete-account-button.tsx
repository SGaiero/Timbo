"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { deleteMyAccount } from "@/features/auth/actions";

export function DeleteAccountButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (
      !window.confirm(
        "¿Seguro que querés eliminar tu cuenta? Esta acción es definitiva.",
      )
    ) {
      return;
    }

    setPending(true);
    setError("");
    const result = await deleteMyAccount();
    setPending(false);

    if (result && !result.ok) {
      setError(result.error);
    }
  }

  return (
    <div className="space-y-1.5 text-right">
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-danger/35 px-3 text-xs font-medium text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <Trash2 className="size-3.5" aria-hidden />
        )}
        {pending ? "Eliminando..." : "Eliminar cuenta"}
      </button>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
