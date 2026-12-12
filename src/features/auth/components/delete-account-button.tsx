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
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className="inline-flex h-10 items-center gap-2 rounded-md border border-danger/40 px-4 text-sm font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Trash2 className="size-4" aria-hidden />
        )}
        {pending ? "Eliminando cuenta..." : "Eliminar mi cuenta"}
      </button>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
