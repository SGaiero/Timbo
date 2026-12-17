"use client";

import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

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

export function VenueGalleryManager({
  venueId,
  venueName,
  initialUrls,
}: {
  venueId: string;
  venueName: string;
  initialUrls: string[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [urls, setUrls] = useState<string[]>(initialUrls);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [deletingUrl, setDeletingUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length === 0) return;

    setError(null);
    setUploadingCount(selected.length);

    const uploaded: string[] = [];
    let failed = 0;

    for (const file of selected) {
      try {
        const prepared = await compressImageFile(file);
        const fd = new FormData();
        fd.append("venueId", venueId);
        fd.append("kind", "gallery");
        fd.append("file", prepared);

        const response = await fetch("/api/venues/upload-image", {
          method: "POST",
          body: fd,
        });
        const json = (await response.json().catch(() => null)) as {
          ok?: boolean;
          url?: string;
          error?: string;
        } | null;

        if (!response.ok || !json?.ok || !json.url) {
          failed += 1;
          setError(json?.error || "Algunas fotos no se pudieron subir.");
          continue;
        }

        uploaded.push(json.url);
      } catch {
        failed += 1;
        setError("Algunas fotos no se pudieron subir. Revisá tu conexión.");
      }
    }

    if (uploaded.length > 0) {
      setUrls((prev) => [...uploaded.reverse(), ...prev]);
      router.refresh();
    }
    if (failed === 0) setError(null);
    setUploadingCount(0);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleDelete(url: string) {
    setError(null);
    setDeletingUrl(url);
    try {
      const response = await fetch("/api/venues/upload-image", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ venueId, url }),
      });
      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !json?.ok) {
        setError(json?.error || "No pudimos eliminar la foto.");
        return;
      }

      setUrls((prev) => prev.filter((item) => item !== url));
      router.refresh();
    } catch {
      setError("No pudimos eliminar la foto. Probá de nuevo.");
    } finally {
      setDeletingUrl(null);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Galería ({urls.length})
          </h3>
          <p className="text-[11px] text-muted">Se guardan al instante.</p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploadingCount > 0}
          className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-surface-sunken px-3 text-xs font-medium text-foreground transition-colors hover:border-line-strong disabled:opacity-60"
        >
          {uploadingCount > 0 ? (
            <Loader2 className="size-3.5 animate-spin text-accent" aria-hidden />
          ) : (
            <ImagePlus className="size-3.5 text-accent" aria-hidden />
          )}
          {uploadingCount > 0 ? `Subiendo ${uploadingCount}...` : "Agregar fotos"}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFiles}
        className="sr-only"
      />

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploadingCount > 0}
          aria-label="Subir fotos a la galería"
          className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-surface-sunken/60 text-muted transition-colors hover:border-accent/60 hover:text-foreground disabled:opacity-60"
        >
          {uploadingCount > 0 ? (
            <Loader2 className="size-5 animate-spin text-accent" aria-hidden />
          ) : (
            <ImagePlus className="size-5 text-accent" aria-hidden />
          )}
          <span className="text-[11px] font-medium">Sumar</span>
        </button>

        {Array.from({ length: uploadingCount }).map((_, idx) => (
          <div
            key={`uploading-${idx}`}
            className="grid aspect-square place-items-center rounded-xl border border-line bg-surface-sunken"
          >
            <Loader2 className="size-5 animate-spin text-muted" aria-hidden />
          </div>
        ))}

        {urls.map((url) => {
          const isDeleting = deletingUrl === url;
          return (
            <div
              key={url}
              className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-surface-sunken"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Foto de ${venueName}`}
                className="size-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleDelete(url)}
                disabled={isDeleting}
                aria-label="Eliminar foto"
                className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/65 text-white backdrop-blur-md transition-opacity hover:bg-danger sm:opacity-0 sm:group-hover:opacity-100"
              >
                {isDeleting ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <Trash2 className="size-3.5" aria-hidden />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </section>
  );
}
