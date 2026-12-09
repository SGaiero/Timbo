"use client";

import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { initialFormState } from "@/core/forms/form-state";
import { respondApplication } from "@/features/matchmaking/actions";

export function RespondApplicationForm({
  applicationId,
  challengeId,
}: {
  applicationId: string;
  challengeId: string;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(respondApplication, initialFormState);

  useEffect(() => {
    if (state.status === "success") router.refresh();
  }, [state.status, router]);

  return (
    <form action={formAction} className="flex flex-col items-end gap-2">
      <input type="hidden" name="applicationId" value={applicationId} />
      <input type="hidden" name="challengeId" value={challengeId} />
      <div className="flex gap-2">
        <button
          type="submit"
          name="accept"
          value="false"
          className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft"
        >
          <X className="size-3.5" aria-hidden />
          Rechazar
        </button>
        <button
          type="submit"
          name="accept"
          value="true"
          className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
        >
          <Check className="size-3.5" aria-hidden />
          Aceptar
        </button>
      </div>
      <FormAlert status={state.status} message={state.message} className="text-right" />
    </form>
  );
}
