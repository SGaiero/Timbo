/**
 * Link click-to-chat de WhatsApp. Normaliza el teléfono argentino: si viene sin
 * país agrega `54 9` (celular), y si ya trae `54` o `9` lo respeta. Es el
 * “nivel 0” de WhatsApp (sin API ni costo).
 */
export function whatsappLink(
  phone: string | null | undefined,
  message: string,
): string | null {
  if (!phone) return null;

  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;

  // Prefijo internacional escrito como 00.
  if (digits.startsWith("00")) digits = digits.slice(2);

  if (digits.startsWith("54")) {
    // Ya viene con país; si es celular sin el 9, no lo tocamos para no romper
    // números que ya funcionan.
  } else if (digits.startsWith("9")) {
    digits = `54${digits}`;
  } else {
    // Celular argentino: 54 + 9 + área + número. Se descarta el 0 de discado.
    digits = `549${digits.replace(/^0+/, "")}`;
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
