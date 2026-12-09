"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { updateProfile } from "@/features/profile/actions";
import type { CityOption } from "@/features/profile/data/queries";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export function ProfileForm({
  cities,
  defaultName,
  defaultPhone,
  defaultCityId,
  defaultAvatarUrl,
  afterSaveRedirect,
}: {
  cities: CityOption[];
  defaultName: string;
  defaultPhone: string;
  defaultCityId: number | null;
  defaultAvatarUrl: string | null;
  afterSaveRedirect?: string;
}) {
  const [state, formAction] = useActionState(updateProfile, initialFormState);
  const [preview, setPreview] = useState<string | null>(defaultAvatarUrl);
  const [fileError, setFileError] = useState("");

  function handleAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setFileError("");

    if (!file) {
      setPreview(defaultAvatarUrl);
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFileError("La foto tiene que ser JPG, PNG o WebP.");
      event.target.value = "";
      setPreview(defaultAvatarUrl);
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFileError("La foto no puede superar los 2 MB.");
      event.target.value = "";
      setPreview(defaultAvatarUrl);
      return;
    }

    setPreview(URL.createObjectURL(file));
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {afterSaveRedirect ? (
        <input type="hidden" name="redirectTo" value={afterSaveRedirect} />
      ) : null}

      <div className="flex items-center gap-3">
        <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-surface-raised text-lg font-black">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="size-full object-cover" />
          ) : (
            initials(defaultName || "Timbo")
          )}
        </span>
        <div className="min-w-0 flex-1">
          <Label htmlFor="avatar">Foto de perfil</Label>
          <input
            id="avatar"
            name="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleAvatar}
            className="mt-1 block w-full text-xs text-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface-raised file:px-3 file:py-2 file:text-xs file:font-semibold file:text-foreground hover:file:bg-surface active:file:bg-surface-raised"
          />
          <p className="mt-1 text-[11px] text-muted">JPG, PNG o WebP · hasta 2 MB</p>
        </div>
      </div>

      {fileError ? (
        <p role="alert" className="rounded-sm bg-danger-soft px-3 py-2 text-xs text-danger">
          {fileError}
        </p>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="fullName">Nombre y apellido</Label>
        <Input
          id="fullName"
          name="fullName"
          defaultValue={defaultName}
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="phone">Teléfono (opcional)</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={defaultPhone}
          autoComplete="tel"
          inputMode="tel"
          placeholder="+54 9 11 5555 5555"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cityId">Ciudad</Label>
        <Select id="cityId" name="cityId" defaultValue={defaultCityId ?? ""} required>
          <option value="" disabled>
            Elegí tu ciudad
          </option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.label}
            </option>
          ))}
        </Select>
      </div>

      <FormAlert status={state.status} message={state.message} />

      <SubmitButton label="Guardar perfil" pendingLabel="Guardando..." />
    </form>
  );
}
