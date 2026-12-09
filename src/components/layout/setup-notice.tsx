import { AlertTriangle } from "lucide-react";
import { isSupabaseConfigured } from "@/core/config/env";

/**
 * Aviso de configuración para desarrollo: si falta la anon key, la app funciona
 * en modo lectura vacía pero no permite autenticarse ni escribir.
 */
export function SetupNotice({ compact = false }: { compact?: boolean }) {
  if (isSupabaseConfigured) return null;

  if (compact) {
    return (
      <p className="mb-4 rounded-sm bg-warning-soft px-3 py-2 text-sm text-warning">
        Falta la anon key de Supabase en <code>.env.local</code>. Completala y
        reiniciá el servidor.
      </p>
    );
  }

  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-2 rounded-md border border-warning/40 bg-warning-soft px-3 py-2 text-xs text-warning"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>
        <span className="font-semibold">Modo sin configurar.</span> Agregá{" "}
        <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en{" "}
        <code className="font-mono">.env.local</code> para habilitar login,
        reservas y equipos.
      </p>
    </div>
  );
}
