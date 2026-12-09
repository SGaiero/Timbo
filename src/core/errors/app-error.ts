export class AppError extends Error {
  readonly code: string;

  constructor(message: string, code = "app_error") {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export function toMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Ocurrió un error inesperado. Probá de nuevo.";
}
