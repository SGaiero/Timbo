"use client";

import { Camera, ImagePlus, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/core/utils/cn";

type Props = {
  id: string;
  name: string;
  currentUrl?: string | null;
  alt: string;
  aspect?: "cover" | "court";
  emptyLabel?: string;
};

async function compressImageFile(file: File): Promise<File> {
  if (typeof window === "undefined") return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("image_load_failed"));
      el.src = objectUrl;
    });

    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), "image/jpeg", 0.85),
    );
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "foto";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ImagePicker({
  id,
  name,
  currentUrl,
  alt,
  aspect = "cover",
  emptyLabel = "Subir foto",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setProcessing(true);
    try {
      const compressed = await compressImageFile(file);
      if (inputRef.current && typeof DataTransfer !== "undefined") {
        const dt = new DataTransfer();
        dt.items.add(compressed);
        inputRef.current.files = dt.files;
      }
      const nextUrl = URL.createObjectURL(compressed);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } finally {
      setProcessing(false);
    }
  }

  const displayUrl = previewUrl ?? currentUrl ?? null;

  return (
    <div className="space-y-1.5">
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="sr-only"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={processing}
        className={cn(
          "group relative block w-full overflow-hidden rounded-xl border border-line bg-surface-sunken text-left transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          aspect === "cover" ? "aspect-[16/9]" : "aspect-[16/10]",
        )}
      >
        {displayUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displayUrl}
              alt={alt}
              className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
              {previewUrl ? (
                <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-contrast shadow-sm">
                  Lista para guardar
                </span>
              ) : (
                <span />
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-colors group-hover:bg-black/80">
                {processing ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <Camera className="size-3.5" aria-hidden />
                )}
                {processing ? "Procesando..." : "Cambiar foto"}
              </span>
            </div>
          </>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center">
            <span className="grid size-11 place-items-center rounded-full bg-surface text-foreground shadow-sm ring-1 ring-line transition-transform group-hover:scale-105">
              {processing ? (
                <Loader2 className="size-5 animate-spin text-accent" aria-hidden />
              ) : (
                <ImagePlus className="size-5 text-accent" aria-hidden />
              )}
            </span>
            <span className="text-xs font-medium text-foreground-secondary">
              {processing ? "Procesando foto..." : emptyLabel}
            </span>
          </div>
        )}
      </button>
    </div>
  );
}
