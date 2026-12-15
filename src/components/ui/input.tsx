import type * as React from "react";
import { cn } from "@/core/utils/cn";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "block h-9 w-full min-w-0 max-w-full appearance-none rounded-md border border-line bg-surface px-3 text-base text-foreground transition-colors md:text-[13px]",
        "placeholder:text-muted/80 hover:border-line-strong",
        "focus-visible:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      className={cn("text-xs font-medium text-foreground-secondary", className)}
      {...props}
    />
  );
}
