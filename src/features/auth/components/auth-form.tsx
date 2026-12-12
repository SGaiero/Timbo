"use client";

import { Building2, Eye, EyeOff, Loader2, Trophy } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { signIn, signUp } from "@/features/auth/actions";
import { initialAuthState } from "@/features/auth/types";

type AuthFormProps = {
  mode: "login" | "register";
  next?: string;
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56V6.63H1.29a12 12 0 0 0 0 10.74l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.29 6.63l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function AuthForm({ mode, next }: AuthFormProps) {
  const isRegister = mode === "register";
  const action = isRegister ? signUp : signIn;
  const [state, formAction, pending] = useActionState(action, initialAuthState);
  const [showPassword, setShowPassword] = useState(false);

  const googleHref = next
    ? `/auth/google?next=${encodeURIComponent(next)}`
    : "/auth/google";

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}

      {isRegister ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">¿Cómo vas a usar Timbo?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-line bg-surface p-3 transition-colors hover:bg-surface-raised has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
              <input
                type="radio"
                name="accountType"
                value="player"
                defaultChecked
                className="sr-only"
              />
              <Trophy className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>
                <span className="block text-sm font-semibold">Soy jugador</span>
                <span className="block text-xs text-muted">
                  Reservo canchas y busco rival.
                </span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-line bg-surface p-3 transition-colors hover:bg-surface-raised has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
              <input
                type="radio"
                name="accountType"
                value="venue"
                className="sr-only"
              />
              <Building2 className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>
                <span className="block text-sm font-semibold">Tengo un complejo</span>
                <span className="block text-xs text-muted">
                  Gestiono canchas y reservas.
                </span>
              </span>
            </label>
          </div>
        </fieldset>
      ) : null}

      {isRegister ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fullName">Nombre y apellido</Label>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            placeholder="Juan Pérez"
            required
            minLength={2}
            maxLength={80}
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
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

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Contraseña</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={isRegister ? "new-password" : "current-password"}
            placeholder={isRegister ? "Mínimo 8 caracteres" : "Tu contraseña"}
            className="pr-11"
            required
            minLength={isRegister ? 8 : undefined}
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

      {!isRegister ? (
        <p className="-mt-1 text-right text-xs">
          <Link
            href="/recuperar"
            className="font-medium text-accent hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </p>
      ) : null}

      {isRegister ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirmPassword">Repetí la contraseña</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Repetí tu contraseña"
            required
            minLength={8}
            maxLength={72}
          />
        </div>
      ) : null}

      <Button type="submit" size="lg" disabled={pending} className="mt-1 w-full">
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        {isRegister ? "Crear cuenta" : "Entrar"}
      </Button>

      {state.message ? (
        <p
          role="status"
          className={
            state.status === "error"
              ? "rounded-sm bg-danger-soft px-3 py-2 text-sm text-danger"
              : "rounded-sm bg-success-soft px-3 py-2 text-sm text-success"
          }
        >
          {state.message}
        </p>
      ) : null}

      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        o
        <span className="h-px flex-1 bg-line" />
      </div>

      <a
        href={googleHref}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-line bg-surface text-sm font-semibold tracking-tight transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <GoogleIcon />
        Continuar con Google
      </a>

      <p className="text-center text-sm text-muted">
        {isRegister ? (
          <>
            ¿Ya tenés cuenta?{" "}
            <Link href="/login" className="font-medium text-accent hover:underline">
              Entrá
            </Link>
          </>
        ) : (
          <>
            ¿Primera vez?{" "}
            <Link href="/registro" className="font-medium text-accent hover:underline">
              Creá tu cuenta
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
