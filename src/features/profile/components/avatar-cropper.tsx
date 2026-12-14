"use client";

import { Check, Move, RotateCcw, X, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";

const VIEWPORT = 208;
const OUTPUT_SIZE = 512;

type CropState = {
  zoom: number;
  offsetX: number;
  offsetY: number;
};

export function AvatarCropper({
  src,
  fileName,
  onCancel,
  onConfirm,
}: {
  src: string;
  fileName: string;
  onCancel: () => void;
  onConfirm: (croppedFile: File, previewUrl: string) => void;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [crop, setCrop] = useState<CropState>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setNatural(null);
    setCrop({ zoom: 1, offsetX: 0, offsetY: 0 });
  }, [src]);

  const baseScale = natural
    ? Math.max(VIEWPORT / natural.w, VIEWPORT / natural.h)
    : 1;
  const dispW = natural ? natural.w * baseScale * crop.zoom : VIEWPORT;
  const dispH = natural ? natural.h * baseScale * crop.zoom : VIEWPORT;
  const maxX = Math.max(0, (dispW - VIEWPORT) / 2);
  const maxY = Math.max(0, (dispH - VIEWPORT) / 2);

  function clamp(x: number, y: number, nextMaxX = maxX, nextMaxY = maxY) {
    return {
      offsetX: Math.min(nextMaxX, Math.max(-nextMaxX, x)),
      offsetY: Math.min(nextMaxY, Math.max(-nextMaxY, y)),
    };
  }

  function handleZoom(nextZoom: number) {
    if (!natural) return;
    const nextW = natural.w * baseScale * nextZoom;
    const nextH = natural.h * baseScale * nextZoom;
    const nextMaxX = Math.max(0, (nextW - VIEWPORT) / 2);
    const nextMaxY = Math.max(0, (nextH - VIEWPORT) / 2);
    const clamped = clamp(crop.offsetX, crop.offsetY, nextMaxX, nextMaxY);
    setCrop({ zoom: nextZoom, ...clamped });
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      origX: crop.offsetX,
      origY: crop.offsetY,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;
    const dx = event.clientX - dragRef.current.startX;
    const dy = event.clientY - dragRef.current.startY;
    const clamped = clamp(dragRef.current.origX + dx, dragRef.current.origY + dy);
    setCrop((prev) => ({ ...prev, ...clamped }));
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (dragRef.current) {
      event.currentTarget.releasePointerCapture(event.pointerId);
      dragRef.current = null;
    }
  }

  async function handleApply() {
    const img = imgRef.current;
    if (!img || !natural || exporting) return;
    setExporting(true);

    try {
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const ratio = OUTPUT_SIZE / VIEWPORT;
      const drawW = dispW * ratio;
      const drawH = dispH * ratio;
      const drawX = (OUTPUT_SIZE - drawW) / 2 + crop.offsetX * ratio;
      const drawY = (OUTPUT_SIZE - drawH) / 2 + crop.offsetY * ratio;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(
          (result) => {
            if (result) {
              resolve(result);
              return;
            }
            canvas.toBlob((fallback) => resolve(fallback), "image/jpeg", 0.9);
          },
          "image/webp",
          0.9,
        );
      });

      if (!blob) return;

      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const baseName = fileName.replace(/\.[^.]+$/, "") || "avatar";
      const file = new File([blob], `${baseName}.${ext}`, { type: blob.type });
      const previewUrl = URL.createObjectURL(blob);
      onConfirm(file, previewUrl);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="rounded-lg border border-line bg-surface-sunken/70 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-foreground">
            Encuadrá tu foto de perfil
          </p>
          <p className="text-[11px] text-muted">
            Arrastrá la imagen o usá los controles para elegir qué parte se ve.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCrop({ zoom: 1, offsetX: 0, offsetY: 0 })}
          className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:border-line-strong hover:text-foreground"
        >
          <RotateCcw className="size-3" aria-hidden />
          Centrar
        </button>
      </div>

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ width: VIEWPORT, height: VIEWPORT }}
          className="relative flex shrink-0 cursor-grab touch-none items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-raised active:cursor-grabbing"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={src}
            alt="Vista previa para encuadrar"
            draggable={false}
            onLoad={(event) => {
              const target = event.currentTarget;
              setNatural({ w: target.naturalWidth, h: target.naturalHeight });
            }}
            style={{
              width: `${dispW}px`,
              height: `${dispH}px`,
              transform: `translate(${crop.offsetX}px, ${crop.offsetY}px)`,
            }}
            className="pointer-events-none max-h-none max-w-none select-none"
          />

          {/* Máscara circular para mostrar exactamente lo que se verá en el avatar */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-accent/80 shadow-[0_0_0_9999px_rgba(16,20,29,0.62)]"
          />
          <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-surface/85 px-1.5 py-0.5 text-[10px] font-medium text-foreground-secondary backdrop-blur-xs">
            <Move className="size-2.5" aria-hidden />
            Arrastrar
          </span>
        </div>

        <div className="w-full flex-1 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="avatar-zoom" className="inline-flex items-center gap-1.5 font-medium text-foreground-secondary">
                <ZoomIn className="size-3.5 text-muted" aria-hidden />
                Zoom
              </label>
              <span className="tabular-nums text-muted">{crop.zoom.toFixed(2)}x</span>
            </div>
            <input
              id="avatar-zoom"
              type="range"
              min={1}
              max={2.5}
              step={0.05}
              value={crop.zoom}
              onChange={(event) => handleZoom(Number(event.target.value))}
              className="h-1.5 w-full cursor-pointer accent-accent"
            />
          </div>

          {maxY > 0 ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="avatar-offset-y" className="font-medium text-foreground-secondary">
                  Altura (arriba / abajo)
                </label>
                <span className="tabular-nums text-muted">
                  {Math.round(((crop.offsetY + maxY) / (2 * maxY)) * 100)}%
                </span>
              </div>
              <input
                id="avatar-offset-y"
                type="range"
                min={-maxY}
                max={maxY}
                step={1}
                value={crop.offsetY}
                onChange={(event) =>
                  setCrop((prev) => ({
                    ...prev,
                    offsetY: Number(event.target.value),
                  }))
                }
                className="h-1.5 w-full cursor-pointer accent-accent"
              />
            </div>
          ) : null}

          {maxX > 0 ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="avatar-offset-x" className="font-medium text-foreground-secondary">
                  Posición horizontal
                </label>
                <span className="tabular-nums text-muted">
                  {Math.round(((crop.offsetX + maxX) / (2 * maxX)) * 100)}%
                </span>
              </div>
              <input
                id="avatar-offset-x"
                type="range"
                min={-maxX}
                max={maxX}
                step={1}
                value={crop.offsetX}
                onChange={(event) =>
                  setCrop((prev) => ({
                    ...prev,
                    offsetX: Number(event.target.value),
                  }))
                }
                className="h-1.5 w-full cursor-pointer accent-accent"
              />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleApply}
              disabled={!natural || exporting}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <Check className="size-3.5" aria-hidden />
              {exporting ? "Aplicando..." : "Aplicar encuadre"}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-foreground-secondary transition-colors hover:border-line-strong hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
