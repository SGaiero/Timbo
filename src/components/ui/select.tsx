import type * as React from "react";
import { cn } from "@/core/utils/cn";

export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full appearance-none rounded-md border border-line bg-surface px-3 text-base text-foreground transition-colors md:text-[13px]",
        "hover:border-line-strong",
        "focus-visible:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "min-h-20 w-full resize-y rounded-md border border-line bg-surface px-3 py-2 text-base text-foreground transition-colors md:text-[13px]",
        "placeholder:text-muted/80 hover:border-line-strong",
        "focus-visible:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
