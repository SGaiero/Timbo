"use client";

import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/core/utils/cn";

export function VenuePhotoGallery({
  venueName,
  coverUrl,
  galleryUrls,
  variant = "grid",
}: {
  venueName: string;
  coverUrl: string | null;
  galleryUrls: string[];
  variant?: "grid" | "single";
}) {
  const photos = useMemo(() => {
    const unique = new Set<string>();
    if (coverUrl) unique.add(coverUrl);
    for (const url of galleryUrls) {
      if (url) unique.add(url);
    }
    return Array.from(unique);
  }, [coverUrl, galleryUrls]);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLightboxIndex(null);
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % photos.length,
        );
      } else if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length,
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, photos.length]);

  if (photos.length === 0) return null;

  const mainPhoto = photos[0]!;
  const extraPhotos = photos.slice(1);
  const desktopSidePhotos = extraPhotos.slice(0, 4);

  return (
    <>
      {variant === "single" || photos.length === 1 ? (
        <button
          type="button"
          onClick={() => setLightboxIndex(0)}
          className="group relative block w-full overflow-hidden rounded-2xl border border-line bg-surface-sunken text-left"
        >
          <div className="aspect-[16/10] w-full max-h-[380px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mainPhoto}
              alt={venueName}
              className="size-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </div>
          {photos.length > 1 ? (
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
              <Images className="size-3.5" aria-hidden />
              {photos.length} fotos
            </span>
          ) : null}
        </button>
      ) : photos.length === 2 ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {photos.map((url, idx) => (
            <button
              key={url}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-surface-sunken"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`${venueName} foto ${idx + 1}`}
                className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {/* Desktop bento grid */}
          <div className="relative hidden gap-2 overflow-hidden rounded-2xl border border-line bg-surface-sunken md:grid md:h-[360px] md:grid-cols-4 md:grid-rows-2">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="group relative col-span-2 row-span-2 overflow-hidden"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mainPhoto}
                alt={venueName}
                className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>

            {desktopSidePhotos.map((url, idx) => {
              const spanClass =
                desktopSidePhotos.length === 2
                  ? "col-span-2 row-span-1"
                  : desktopSidePhotos.length === 3 && idx === 0
                    ? "col-span-2 row-span-1"
                    : "col-span-1 row-span-1";
              return (
                <button
                  key={url}
                  type="button"
                  onClick={() => setLightboxIndex(idx + 1)}
                  className={cn(
                    "group relative overflow-hidden",
                    spanClass,
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`${venueName} foto ${idx + 2}`}
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-black/85"
            >
              <Images className="size-3.5" aria-hidden />
              Ver las {photos.length} fotos
            </button>
          </div>

          {/* Mobile hero + thumbnail strip */}
          <div className="space-y-2 md:hidden">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-line bg-surface-sunken text-left"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mainPhoto}
                alt={venueName}
                className="size-full object-cover"
              />
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                <Images className="size-3" aria-hidden />
                {photos.length} fotos
              </span>
            </button>

            <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {extraPhotos.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setLightboxIndex(idx + 1)}
                  className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-sunken"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`${venueName} foto ${idx + 2}`}
                    className="size-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {lightboxIndex !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fotos de ${venueName}`}
          className="fixed inset-0 z-50 flex flex-col bg-black/95"
        >
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <span className="text-xs font-medium tabular-nums opacity-85">
              {lightboxIndex + 1} / {photos.length} · {venueName}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Cerrar galería"
              className="grid size-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <div
            className="relative flex flex-1 items-center justify-center p-4"
            onClick={() => setLightboxIndex(null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photos[lightboxIndex]!}
              alt={`${venueName} foto ${lightboxIndex + 1}`}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[78vh] max-w-full rounded-lg object-contain"
            />

            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setLightboxIndex(
                      (lightboxIndex - 1 + photos.length) % photos.length,
                    );
                  }}
                  aria-label="Foto anterior"
                  className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-black/80 sm:left-5"
                >
                  <ChevronLeft className="size-5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setLightboxIndex((lightboxIndex + 1) % photos.length);
                  }}
                  aria-label="Foto siguiente"
                  className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-black/80 sm:right-5"
                >
                  <ChevronRight className="size-5" aria-hidden />
                </button>
              </>
            ) : null}
          </div>

          {photos.length > 1 ? (
            <div className="flex justify-center gap-1.5 overflow-x-auto px-4 pb-6 pt-2">
              {photos.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={cn(
                    "size-12 shrink-0 overflow-hidden rounded-md border-2 transition-opacity",
                    idx === lightboxIndex
                      ? "border-accent opacity-100"
                      : "border-transparent opacity-50 hover:opacity-80",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`${venueName} miniatura ${idx + 1}`}
                    className="size-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
