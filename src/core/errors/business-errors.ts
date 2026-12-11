/**
 * Los RPC lanzan mensajes de negocio en español (RAISE EXCEPTION). Mostramos
 * esos mensajes tal cual; cualquier otro error se resume para no filtrar
 * detalles internos de Postgres al usuario.
 */
const KNOWN_MESSAGES = new Set([
  "No autenticado",
  "No autorizado",
  "Reserva inexistente",
  "Cancha inexistente o inactiva",
  "El complejo no está disponible",
  "Ese horario ya está reservado",
  "El horario no está dentro de la grilla de la cancha",
  "La cancha está bloqueada en ese horario",
  "La reserva debe estar dentro del mismo día",
  "La cancha no tiene tarifa configurada para ese horario",
  "La reserva no pertenece al equipo del desafío",
  "La reserva debe caer dentro de la franja publicada",
  "La reserva no está vigente",
  "Esa reserva ya está vinculada a otro desafío",
  "El formato de la cancha no coincide con el del equipo",
  "Desafío inexistente",
  "El desafío no está abierto",
  "El desafío está vencido",
  "Solo el capitán puede postular al equipo",
  "El equipo no está activo",
  "No podés postularte a tu propio desafío",
  "Los formatos de los equipos no coinciden",
  "El equipo ya se postuló a este desafío",
  "La postulación ya fue resuelta",
  "Primero reservá la cancha y vinculala al desafío",
  "La reserva vinculada no está vigente",
  "El desafío no se puede cancelar en su estado actual",
  "Invitación inexistente",
  "La invitación fue revocada",
  "La invitación está vencida",
  "La invitación alcanzó su límite de usos",
  "No pertenecés al equipo",
  "Transferí la capitanía antes de salir del equipo",
  "No podés invitarte a vos mismo",
  "Jugador inexistente",
  "Ya es parte del equipo",
  "Ya invitaste a ese jugador",
  "La invitación ya fue resuelta",
  "No podés invitar a tu propio equipo",
  "El equipo no tiene capitán activo",
  "Ese equipo ya se postuló al desafío",
  "Ya invitaste a ese equipo",
  "Solo el capitán puede reservar para el equipo",
  "La reserva no está pendiente",
  "La reserva está fuera del plazo de cancelación",
  "Solo se pueden cerrar reservas confirmadas",
  "Resultado inválido",
  "Las franjas de apertura se superponen",
  "Las tarifas del mismo día se superponen",
]);

const FALLBACK = "No pudimos completar la operación. Probá de nuevo.";

type ErrorLike = { message?: string } | string | null | undefined;

export function businessMessage(error: ErrorLike): string {
  if (!error) return FALLBACK;
  const message = typeof error === "string" ? error : error.message ?? "";
  if (!message) return FALLBACK;
  if (KNOWN_MESSAGES.has(message)) return message;
  if (message.includes("duplicate key")) return "Ese dato ya existe.";
  if (message.includes("violates row-level security")) {
    return "No tenés permiso para hacer eso.";
  }
  if (message.includes("permission denied")) {
    return "No tenés permiso para hacer eso.";
  }
  if (message.toLowerCase().includes("rate limit")) {
    return "Demasiados intentos seguidos. Esperá unos minutos y volvé a probar.";
  }
  if (message.includes("For security purposes")) {
    return "Esperá unos segundos antes de volver a pedir el link.";
  }
  if (message.toLowerCase().includes("signups not allowed")) {
    return "El registro está deshabilitado en este momento.";
  }
  if (message.includes("Email not confirmed")) {
    return "Primero confirmá tu email con el link que te enviamos.";
  }
  if (message.includes("Invalid login credentials")) {
    return "Email o contraseña incorrectos.";
  }
  if (message.includes("User already registered")) {
    return "Ese email ya tiene una cuenta. Probá iniciar sesión.";
  }
  if (message.toLowerCase().includes("password should be at least")) {
    return "La contraseña es demasiado corta.";
  }
  if (message.toLowerCase().includes("password should contain")) {
    return "La contraseña necesita mayúsculas, minúsculas y números.";
  }
  if (message.includes("Auth session missing")) {
    return "Tu sesión venció. Volvé a entrar.";
  }
  if (message.toLowerCase().includes("provider is not enabled")) {
    return "Ese método de acceso no está disponible por ahora.";
  }
  if (message.includes("Unable to validate email address")) {
    return "Ese email no parece válido.";
  }
  if (message.includes("JWT")) return "Tu sesión venció. Volvé a entrar.";
  return FALLBACK;
}
