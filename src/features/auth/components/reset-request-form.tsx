"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { requestPasswordReset } from "@/features/auth/actions";
import { initialAuthState } from "@/features/auth/types";

export function ResetRequestForm() {
  const [state, formAction] = useActionState(
    requestPasswordReset,
    initialAuthState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email de tu cuenta</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="vos@email.com"
          required
        />
      </div>

      <SubmitButton
        label="Enviar link"
        pendingLabel="Enviando..."
        size="lg"
        className="w-full"
      />

      <FormAlert
        status={state.status === "ok" ? "success" : state.status}
        message={state.message}
      />

      <p className="text-center text-sm text-muted">
        <Link href="/login" className="font-medium text-accent hover:underline">
          Volver a entrar
        </Link>
      </p>
    </form>
  );
}
