import type * as React from "react";
import { cn } from "@/core/utils/cn";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface-sunken text-foreground-secondary ring-1 ring-inset ring-line",
  accent: "bg-accent-soft text-accent ring-1 ring-inset ring-accent/20",
  success: "bg-success-soft text-success ring-1 ring-inset ring-success/20",
  warning: "bg-warning-soft text-warning ring-1 ring-inset ring-warning/20",
  danger: "bg-danger-soft text-danger ring-1 ring-inset ring-danger/20",
  info: "bg-info-soft text-info ring-1 ring-inset ring-info/20",
};

export type BadgeProps = React.ComponentProps<"span"> & {
  tone?: BadgeTone;
};

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-tight",
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
