import { Badge } from "@/components/ui/badge";
import {
  TOURNAMENT_STATUS_LABELS,
  TOURNAMENT_TEAM_STATUS_LABELS,
  TOURNAMENT_TYPE_LABELS,
  type TournamentStatus,
  type TournamentTeamStatus,
  type TournamentType,
} from "@/features/tournaments/utils";

const STATUS_TONE: Record<
  TournamentStatus,
  "neutral" | "accent" | "warning" | "danger" | "info"
> = {
  draft: "neutral",
  open: "accent",
  in_progress: "info",
  completed: "neutral",
  cancelled: "danger",
};

const TEAM_STATUS_TONE: Record<
  TournamentTeamStatus,
  "neutral" | "accent" | "warning" | "danger"
> = {
  pending: "warning",
  approved: "accent",
  rejected: "danger",
};

export function TournamentStatusBadge({ status }: { status: TournamentStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{TOURNAMENT_STATUS_LABELS[status]}</Badge>;
}

export function TournamentTypeBadge({ type }: { type: TournamentType }) {
  return <Badge tone="neutral">{TOURNAMENT_TYPE_LABELS[type]}</Badge>;
}

export function TournamentTeamStatusBadge({
  status,
}: {
  status: TournamentTeamStatus;
}) {
  return (
    <Badge tone={TEAM_STATUS_TONE[status]}>
      {TOURNAMENT_TEAM_STATUS_LABELS[status]}
    </Badge>
  );
}
