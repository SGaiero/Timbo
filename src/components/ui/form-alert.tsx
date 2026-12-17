import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/core/utils/cn";

export function FormAlert({
  status,
  message,
  className,
}: {
  status: "idle" | "success" | "error";
  message: string;
  className?: string;
}) {
  if (!message || status === "idle") return null;

  const isError = status === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-snug shadow-sm",
        isError
          ? "border-danger/25 bg-danger-soft/80 text-danger"
          : "border-accent/25 bg-accent-soft/70 text-foreground",
        className,
      )}
    >
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-full",
          isError
            ? "bg-danger/15 text-danger"
            : "bg-accent/20 text-accent",
        )}
      >
        {isError ? (
          <AlertCircle className="size-3.5" aria-hidden />
        ) : (
          <CheckCircle2 className="size-3.5" aria-hidden />
        )}
      </span>
      <span className="min-w-0 flex-1">{message}</span>
    </div>
  );
}
