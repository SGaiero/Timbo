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
  return (
    <p
      role="status"
      className={cn(
        "rounded-sm px-3 py-2 text-sm",
        status === "error"
          ? "bg-danger-soft text-danger"
          : "bg-success-soft text-success",
        className,
      )}
    >
      {message}
    </p>
  );
}
