const MANUAL_PREFIX = "Manual: ";

export type ManualBookingInfo = {
  customerName: string;
  customerPhone: string | null;
  extraNotes: string | null;
};

export function formatManualBookingNotes(input: {
  customerName: string;
  customerPhone?: string;
  notes?: string;
}): string {
  const name = input.customerName.replace(/\|/g, " ").trim();
  const phone = input.customerPhone?.replace(/\|/g, " ").trim();
  const extra = input.notes?.replace(/\|/g, " ").trim();

  const parts = [`${MANUAL_PREFIX}${name}`];
  if (phone) parts.push(`Tel: ${phone}`);
  if (extra) parts.push(extra);
  return parts.join(" | ");
}

export function parseManualBookingNotes(
  notes: string | null | undefined,
): ManualBookingInfo | null {
  if (!notes || !notes.startsWith(MANUAL_PREFIX)) return null;

  const [rawHead, ...rest] = notes.split(" | ");
  const customerName = rawHead?.slice(MANUAL_PREFIX.length).trim() ?? "";
  if (!customerName) return null;

  let customerPhone: string | null = null;
  const extraParts: string[] = [];

  for (const part of rest) {
    if (part.startsWith("Tel: ")) {
      const phone = part.slice(5).trim();
      if (phone) customerPhone = phone;
    } else if (part.trim()) {
      extraParts.push(part.trim());
    }
  }

  return {
    customerName,
    customerPhone,
    extraNotes: extraParts.length > 0 ? extraParts.join(" · ") : null,
  };
}
