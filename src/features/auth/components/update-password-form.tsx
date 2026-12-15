"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { updatePassword } from "@/features/auth/actions";
import { initialAuthState } from "@/features/auth/types";

export function UpdatePasswordForm() {
  const [state, formAction] = useActionState(updatePassword, initialAuthState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Nueva contraseña</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            className="pr-11"
            required
            minLength={8}
            maxLength={72}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={showPassword}
            className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-surface-raised hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden />
            ) : (
              <Eye className="size-4" aria-hidden />
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirmPassword">Repetí la contraseña</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Repetí la nueva contraseña"
          required
          minLength={8}
          maxLength={72}
        />
      </div>

      <div className="flex justify-end pt-1">
        <SubmitButton
          label="Guardar contraseña"
          pendingLabel="Guardando..."
        />
      </div>

      <FormAlert
        status={state.status === "ok" ? "success" : state.status}
        message={state.message}
      />

      {state.status === "ok" ? (
        <p className="text-center text-sm text-muted">
          <Link href="/inicio" className="font-medium text-accent hover:underline">
            Ir al inicio
          </Link>
        </p>
      ) : null}
    </form>
  );
}
