"use client";

import { Calendar } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/core/utils/cn";

function formatShortDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

export function DateFilterInput({
  name,
  defaultValue = "",
  placeholder = "Fecha",
  ariaLabel = "Filtrar por fecha",
  className,
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  function openPicker() {
    const el = inputRef.current as
      | (HTMLInputElement & { showPicker?: () => void })
      | null;
    if (!el) return;
    try {
      el.showPicker?.();
    } catch {
      // Safari / WKWebView abre el selector nativo directo por el tap en el input.
    }
  }

  return (
    <div
      onClick={openPicker}
      className={cn(
        "relative flex h-8 w-full min-w-0 max-w-full cursor-pointer items-center justify-between gap-2 overflow-hidden rounded-md border border-line bg-surface px-3 transition-colors",
        "hover:border-line-strong focus-within:border-line-strong focus-within:ring-2 focus-within:ring-ring",
        className,
      )}
    >
      <span
        className={cn(
          "truncate text-xs tabular-nums",
          value ? "text-foreground" : "text-muted/80",
        )}
      >
        {value ? formatShortDate(value) : placeholder}
      </span>
      <Calendar className="size-3.5 shrink-0 text-muted" aria-hidden />
      <input
        ref={inputRef}
        type="date"
        name={name}
        value={value}
        aria-label={ariaLabel}
        onChange={(event) => setValue(event.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}
