"use client";

import { Check, Move, RotateCcw, X, ZoomIn } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type TouchEvent,
} from "react";

const VIEWPORT = 224;
const OUTPUT_SIZE = 512;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

type CropState = {
  zoom: number;
  offsetX: number;
  offsetY: number;
};

function clampCrop(
  zoom: number,
  offsetX: number,
  offsetY: number,
  natural: { w: number; h: number } | null,
): CropState {
  const safeZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
  if (!natural) return { zoom: safeZoom, offsetX: 0, offsetY: 0 };
  const baseScale = Math.max(VIEWPORT / natural.w, VIEWPORT / natural.h);
  const maxX = Math.max(0, (natural.w * baseScale * safeZoom - VIEWPORT) / 2);
  const maxY = Math.max(0, (natural.h * baseScale * safeZoom - VIEWPORT) / 2);
  return {
    zoom: safeZoom,
    offsetX: Math.min(maxX, Math.max(-maxX, offsetX)),
    offsetY: Math.min(maxY, Math.max(-maxY, offsetY)),
  };
}

function touchDistance(t1: { clientX: number; clientY: number }, t2: { clientX: number; clientY: number }) {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
}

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
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const pointerDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const touchGestureRef = useRef<
    | {
        mode: "drag";
        startX: number;
        startY: number;
        origX: number;
        origY: number;
      }
    | {
        mode: "pinch";
        startDist: number;
        startMidX: number;
        startMidY: number;
        origZoom: number;
        origX: number;
        origY: number;
      }
    | null
  >(null);

  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [crop, setCrop] = useState<CropState>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const [exporting, setExporting] = useState(false);

  const syncImageSize = useCallback(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setNatural({ w: img.naturalWidth, h: img.naturalHeight });
    }
  }, []);

  useEffect(() => {
    syncImageSize();
  }, [src, syncImageSize]);

  // Evita que iOS Safari / Android WebView capture el gesto como scroll de página.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const preventScroll = (event: globalThis.TouchEvent) => {
      event.preventDefault();
    };
    el.addEventListener("touchmove", preventScroll, { passive: false });
    return () => {
      el.removeEventListener("touchmove", preventScroll);
    };
  }, []);

  const baseScale = natural
    ? Math.max(VIEWPORT / natural.w, VIEWPORT / natural.h)
    : 1;
  const dispW = natural ? natural.w * baseScale * crop.zoom : VIEWPORT;
  const dispH = natural ? natural.h * baseScale * crop.zoom : VIEWPORT;

  function handleZoom(nextZoom: number) {
    setCrop((prev) => clampCrop(nextZoom, prev.offsetX, prev.offsetY, natural));
  }

  // Mouse / lápiz en desktop (en touch lo manejamos con Touch Events para soportar arrastre + pinch).
  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignorar si el navegador no soporta pointer capture.
    }
    pointerDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origX: crop.offsetX,
      origY: crop.offsetY,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || !pointerDragRef.current) return;
    const dx = event.clientX - pointerDragRef.current.startX;
    const dy = event.clientY - pointerDragRef.current.startY;
    setCrop((prev) =>
      clampCrop(
        prev.zoom,
        pointerDragRef.current!.origX + dx,
        pointerDragRef.current!.origY + dy,
        natural,
      ),
    );
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || !pointerDragRef.current) return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignorar.
    }
    pointerDragRef.current = null;
  }

  // Touch nativo en iOS / Android: 1 dedo arrastra, 2 dedos hacen pinch-to-zoom.
  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length === 1) {
      const t = event.touches[0]!;
      touchGestureRef.current = {
        mode: "drag",
        startX: t.clientX,
        startY: t.clientY,
        origX: crop.offsetX,
        origY: crop.offsetY,
      };
    } else if (event.touches.length >= 2) {
      const t1 = event.touches[0]!;
      const t2 = event.touches[1]!;
      touchGestureRef.current = {
        mode: "pinch",
        startDist: Math.max(10, touchDistance(t1, t2)),
        startMidX: (t1.clientX + t2.clientX) / 2,
        startMidY: (t1.clientY + t2.clientY) / 2,
        origZoom: crop.zoom,
        origX: crop.offsetX,
        origY: crop.offsetY,
      };
    }
  }

  function handleTouchMove(event: TouchEvent<HTMLDivElement>) {
    const gesture = touchGestureRef.current;
    if (!gesture) return;

    if (gesture.mode === "drag" && event.touches.length === 1) {
      const t = event.touches[0]!;
      const dx = t.clientX - gesture.startX;
      const dy = t.clientY - gesture.startY;
      setCrop((prev) =>
        clampCrop(prev.zoom, gesture.origX + dx, gesture.origY + dy, natural),
      );
    } else if (gesture.mode === "pinch" && event.touches.length >= 2) {
      const t1 = event.touches[0]!;
      const t2 = event.touches[1]!;
      const dist = touchDistance(t1, t2);
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      const nextZoom = gesture.origZoom * (dist / gesture.startDist);
      const dx = midX - gesture.startMidX;
      const dy = midY - gesture.startMidY;
      setCrop(clampCrop(nextZoom, gesture.origX + dx, gesture.origY + dy, natural));
    }
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length === 1) {
      // Pasó de pinch (2 dedos) a 1 dedo: continúa arrastrando sin salto.
      const t = event.touches[0]!;
      touchGestureRef.current = {
        mode: "drag",
        startX: t.clientX,
        startY: t.clientY,
        origX: crop.offsetX,
        origY: crop.offsetY,
      };
    } else if (event.touches.length === 0) {
      touchGestureRef.current = null;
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
            // En iOS Safari toBlob("image/webp") devuelve "image/png" (muy pesado);
            // en ese caso exportamos JPEG optimizado.
            if (result && result.type === "image/webp") {
              resolve(result);
              return;
            }
            canvas.toBlob((fallback) => resolve(fallback), "image/jpeg", 0.88);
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
            Encuadrá tu foto
          </p>
          <p className="text-[11px] text-muted">
            Arrastrá o pellizcá para acomodar la imagen.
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
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          style={{ width: VIEWPORT, height: VIEWPORT, touchAction: "none" }}
          className="relative flex shrink-0 cursor-grab touch-none select-none items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-raised active:cursor-grabbing"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={src}
            alt="Vista previa para encuadrar"
            draggable={false}
            onLoad={syncImageSize}
            style={{
              width: `${dispW}px`,
              height: `${dispH}px`,
              transform: `translate3d(${crop.offsetX}px, ${crop.offsetY}px, 0)`,
            }}
            className="pointer-events-none max-h-none max-w-none select-none will-change-transform"
          />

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
              <label
                htmlFor="avatar-zoom"
                className="inline-flex items-center gap-1.5 font-medium text-foreground-secondary"
              >
                <ZoomIn className="size-3.5 text-muted" aria-hidden />
                Zoom
              </label>
              <span className="tabular-nums text-muted">{crop.zoom.toFixed(2)}x</span>
            </div>
            <input
              id="avatar-zoom"
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.05}
              value={crop.zoom}
              onChange={(event) => handleZoom(Number(event.target.value))}
              className="h-2 w-full cursor-pointer accent-accent"
            />
          </div>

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
