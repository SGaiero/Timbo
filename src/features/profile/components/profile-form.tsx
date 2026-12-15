"use client";

import { Building2, Camera, Crop, Trophy } from "lucide-react";
import { useActionState, useRef, useState, type ChangeEvent } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { updateProfile } from "@/features/profile/actions";
import { AvatarCropper } from "@/features/profile/components/avatar-cropper";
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
  defaultAccountType,
  showAccountType,
  redirectByAccountType,
}: {
  cities: CityOption[];
  defaultName: string;
  defaultPhone: string;
  defaultCityId: number | null;
  defaultAvatarUrl: string | null;
  afterSaveRedirect?: string;
  defaultAccountType?: "player" | "venue" | null;
  showAccountType?: boolean;
  redirectByAccountType?: boolean;
}) {
  const [state, formAction] = useActionState(updateProfile, initialFormState);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<string | null>(defaultAvatarUrl);
  const [rawImage, setRawImage] = useState<{ src: string; name: string } | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [hasPendingCrop, setHasPendingCrop] = useState(false);
  const [fileError, setFileError] = useState("");
  const [accountType, setAccountType] = useState<"player" | "venue">(
    defaultAccountType ?? "player",
  );

  function handleAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setFileError("");

    if (!file) {
      setPreview(defaultAvatarUrl);
      setRawImage(null);
      setIsCropping(false);
      setHasPendingCrop(false);
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFileError("La foto tiene que ser JPG, PNG o WebP.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFileError("La foto original no puede superar los 10 MB.");
      event.target.value = "";
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setRawImage({ src: objectUrl, name: file.name });
    setIsCropping(true);
  }

  function handleCropConfirm(croppedFile: File, croppedPreviewUrl: string) {
    if (croppedFile.size > 2 * 1024 * 1024) {
      setFileError("La imagen recortada superó los 2 MB. Probá con otra foto.");
      return;
    }

    if (fileInputRef.current) {
      const dt = new DataTransfer();
      dt.items.add(croppedFile);
      fileInputRef.current.files = dt.files;
    }

    setPreview(croppedPreviewUrl);
    setIsCropping(false);
    setHasPendingCrop(true);
    setFileError("");
  }

  function handleCropCancel() {
    setIsCropping(false);
    if (!hasPendingCrop && fileInputRef.current) {
      fileInputRef.current.value = "";
      setRawImage(null);
    }
  }

  return (
    <form action={formAction} className="space-y-6">
      {afterSaveRedirect ? (
        <input type="hidden" name="redirectTo" value={afterSaveRedirect} />
      ) : null}
      {!afterSaveRedirect && redirectByAccountType ? (
        <input
          type="hidden"
          name="redirectTo"
          value={accountType === "venue" ? "/panel" : "/inicio"}
        />
      ) : null}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface-sunken/40 p-4">
          <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-surface-raised text-lg font-black ring-2 ring-line/60 ring-offset-2 ring-offset-surface">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="size-full object-cover" />
            ) : (
              initials(defaultName || "Timbo")
            )}
          </span>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div>
              <p className="text-sm font-semibold text-foreground">
                {defaultName || "Tu foto de perfil"}
              </p>
              <p className="text-[11px] text-muted">
                JPG, PNG o WebP · podés encuadrarla antes de guardar
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                id="avatar"
                name="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatar}
                className="sr-only"
              />
              <label
                htmlFor="avatar"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
              >
                <Camera className="size-3.5 text-muted" aria-hidden />
                Cambiar foto
              </label>
              {rawImage && !isCropping ? (
                <button
                  type="button"
                  onClick={() => setIsCropping(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-foreground-secondary transition-colors hover:border-line-strong hover:text-foreground"
                >
                  <Crop className="size-3.5 text-muted" aria-hidden />
                  Reencuadrar
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {isCropping && rawImage ? (
          <AvatarCropper
            key={rawImage.src}
            src={rawImage.src}
            fileName={rawImage.name}
            onCancel={handleCropCancel}
            onConfirm={handleCropConfirm}
          />
        ) : null}
      </div>

      {fileError ? (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-xs text-danger">
          {fileError}
        </p>
      ) : null}

      {showAccountType ? (
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-medium text-foreground-secondary">
            ¿Cómo vas a usar Timbo?
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="group flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-surface p-3.5 transition-colors hover:border-line-strong hover:bg-surface-raised/60 has-[:checked]:border-accent has-[:checked]:bg-accent-soft/60">
              <input
                type="radio"
                name="accountType"
                value="player"
                checked={accountType === "player"}
                onChange={() => setAccountType("player")}
                className="sr-only"
              />
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-raised text-accent group-has-[:checked]:bg-accent group-has-[:checked]:text-accent-contrast">
                <Trophy className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">
                  Soy jugador
                </span>
                <span className="block text-xs text-muted">
                  Reservo canchas y busco rival.
                </span>
              </span>
            </label>
            <label className="group flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-surface p-3.5 transition-colors hover:border-line-strong hover:bg-surface-raised/60 has-[:checked]:border-accent has-[:checked]:bg-accent-soft/60">
              <input
                type="radio"
                name="accountType"
                value="venue"
                checked={accountType === "venue"}
                onChange={() => setAccountType("venue")}
                className="sr-only"
              />
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-raised text-accent group-has-[:checked]:bg-accent group-has-[:checked]:text-accent-contrast">
                <Building2 className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">
                  Tengo un complejo
                </span>
                <span className="block text-xs text-muted">
                  Gestiono canchas y reservas.
                </span>
              </span>
            </label>
          </div>
        </fieldset>
      ) : null}

      <div className="space-y-4">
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

        <div className="grid gap-4 sm:grid-cols-2">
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
        </div>
      </div>

      <div className="space-y-3 border-t border-line pt-4">
        <FormAlert status={state.status} message={state.message} />
        <div className="flex justify-end">
          <SubmitButton label="Guardar perfil" pendingLabel="Guardando..." />
        </div>
      </div>
    </form>
  );
}
