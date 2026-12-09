import { cn } from "@/core/utils/cn";

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("animate-pulse rounded-sm bg-surface-raised", className)}
      {...props}
    />
  );
}
