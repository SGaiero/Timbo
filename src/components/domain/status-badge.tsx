import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { Database } from "@/types/database.types";

type BookingStatus = Database["public"]["Enums"]["booking_status"];
type ChallengeStatus = Database["public"]["Enums"]["challenge_status"];
type ApplicationStatus = Database["public"]["Enums"]["application_status"];
type VenueStatus = Database["public"]["Enums"]["venue_status"];
type MatchStatus = Database["public"]["Enums"]["match_status"];

const bookingMap: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Pendiente", tone: "warning" },
  confirmed: { label: "Confirmada", tone: "success" },
  cancelled: { label: "Cancelada", tone: "neutral" },
  completed: { label: "Jugada", tone: "neutral" },
  no_show: { label: "No se jugó", tone: "neutral" },
  expired: { label: "Vencida", tone: "neutral" },
};

const challengeMap: Record<ChallengeStatus, { label: string; tone: BadgeTone }> = {
  open: { label: "Abierto", tone: "accent" },
  negotiating: { label: "En negociación", tone: "warning" },
  matched: { label: "Partido cerrado", tone: "success" },
  cancelled: { label: "Cancelado", tone: "neutral" },
  expired: { label: "Vencido", tone: "neutral" },
};

const applicationMap: Record<ApplicationStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Pendiente", tone: "warning" },
  accepted: { label: "Aceptada", tone: "success" },
  rejected: { label: "Rechazada", tone: "neutral" },
  withdrawn: { label: "Retirada", tone: "neutral" },
};

const venueMap: Record<VenueStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: "Sin publicar", tone: "warning" },
  active: { label: "Publicado", tone: "success" },
  suspended: { label: "Suspendido", tone: "danger" },
};

const matchMap: Record<MatchStatus, { label: string; tone: BadgeTone }> = {
  scheduled: { label: "Agendado", tone: "warning" },
  confirmed: { label: "Confirmado", tone: "success" },
  played: { label: "Jugado", tone: "neutral" },
  cancelled: { label: "Cancelado", tone: "neutral" },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const info = bookingMap[status];
  return <Badge tone={info.tone}>{info.label}</Badge>;
}

export function ChallengeStatusBadge({ status }: { status: ChallengeStatus }) {
  const info = challengeMap[status];
  return <Badge tone={info.tone}>{info.label}</Badge>;
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const info = applicationMap[status];
  return <Badge tone={info.tone}>{info.label}</Badge>;
}

export function VenueStatusBadge({ status }: { status: VenueStatus }) {
  const info = venueMap[status];
  return <Badge tone={info.tone}>{info.label}</Badge>;
}

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  const info = matchMap[status];
  return <Badge tone={info.tone}>{info.label}</Badge>;
}

export function FormatBadge({ format }: { format: string }) {
  return <Badge tone="neutral">{format.toUpperCase()}</Badge>;
}
