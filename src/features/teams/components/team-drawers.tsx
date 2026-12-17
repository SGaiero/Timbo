"use client";

import { Hash, Link2, Pencil, UserPlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { CopyLinkButton } from "@/components/domain/copy-link-button";
import { Button } from "@/components/ui/button";
import { CancelTeamInvitationButton } from "@/features/teams/components/cancel-team-invitation-button";
import { CreateInviteForm } from "@/features/teams/components/create-invite-form";
import { EditTeamForm } from "@/features/teams/components/edit-team-form";
import {
  InvitePlayerForm,
  type InviteFriendOption,
} from "@/features/teams/components/invite-player-form";
import { JerseyNumbersForm } from "@/features/teams/components/jersey-numbers-form";
import { RevokeInviteButton } from "@/features/teams/components/revoke-invite-button";

type SentInvitation = {
  id: string;
  fullName: string;
  avatarUrl: string | null;
};

type ActiveInvite = {
  id: string;
  token: string;
  maxUses: number | null;
  expiresAt: string | null;
};

type JerseyMember = {
  profileId: string;
  fullName: string;
  jerseyNumber: number | null;
  role: "captain" | "player";
};

function DrawerShell({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-float">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            {subtitle ? <p className="text-xs text-muted">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="grid size-8 place-items-center rounded-sm text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function InviteTeamDrawer({
  teamId,
  sentInvitations,
  activeInvites,
  friends = [],
}: {
  teamId: string;
  sentInvitations: SentInvitation[];
  activeInvites: ActiveInvite[];
  friends?: InviteFriendOption[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" size="sm" onClick={() => setOpen(true)}>
        <UserPlus className="size-3.5" aria-hidden />
        Invitar
        {sentInvitations.length > 0 ? (
          <span className="ml-0.5 rounded-full bg-black/20 px-1.5 py-0.2 text-[10px]">
            {sentInvitations.length}
          </span>
        ) : null}
      </Button>

      <DrawerShell
        open={open}
        onClose={() => setOpen(false)}
        title="Invitar jugadores"
        subtitle="Elegí entre tus amigos, buscá por nombre o compartí un link."
      >
        <div className="space-y-6">
          <InvitePlayerForm teamId={teamId} friends={friends} />

          {sentInvitations.length > 0 ? (
            <div className="space-y-2 border-t border-line pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Invitaciones enviadas
              </p>
              <ul className="divide-y divide-line rounded-sm border border-line">
                {sentInvitations.map((invitation) => (
                  <li
                    key={invitation.id}
                    className="flex items-center justify-between gap-3 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-xs font-bold">
                        {invitation.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={invitation.avatarUrl}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : (
                          invitation.fullName.charAt(0).toUpperCase()
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {invitation.fullName}
                        </p>
                        <p className="text-xs text-muted">Pendiente</p>
                      </div>
                    </div>
                    <CancelTeamInvitationButton
                      invitationId={invitation.id}
                      teamId={teamId}
                      playerName={invitation.fullName}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-3 border-t border-line pt-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
              <Link2 className="size-3.5 text-accent" aria-hidden />
              Link de invitación
            </p>
            <CreateInviteForm teamId={teamId} />

            {activeInvites.length > 0 ? (
              <ul className="space-y-2">
                {activeInvites.map((invite) => (
                  <li
                    key={invite.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-surface-sunken px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs text-foreground-secondary">
                        /unirse/{invite.token}
                      </p>
                      <p className="text-[11px] text-muted">
                        {invite.maxUses
                          ? `Hasta ${invite.maxUses} usos`
                          : "Sin límite de usos"}
                        {invite.expiresAt
                          ? ` · vence ${new Date(invite.expiresAt).toLocaleDateString("es-AR")}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <CopyLinkButton
                        path={`/unirse/${invite.token}`}
                        label="Compartir"
                        title="Invitación a equipo en Timbo."
                        text="Sumate a mi equipo en Timbo."
                      />
                      <RevokeInviteButton inviteId={invite.id} teamId={teamId} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </DrawerShell>
    </>
  );
}

export function JerseysTeamDrawer({
  teamId,
  members,
}: {
  teamId: string;
  members: JerseyMember[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
      >
        <Hash className="size-3.5" aria-hidden />
        Dorsales
      </Button>

      <DrawerShell
        open={open}
        onClose={() => setOpen(false)}
        title="Dorsales"
        subtitle="Asigná el número de camiseta de cada jugador."
      >
        <JerseyNumbersForm teamId={teamId} members={members} />
      </DrawerShell>
    </>
  );
}

export function EditTeamDrawer({
  teamId,
  defaultName,
  defaultDescription,
}: {
  teamId: string;
  defaultName: string;
  defaultDescription: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
      >
        <Pencil className="size-3.5" aria-hidden />
        Editar
      </Button>

      <DrawerShell
        open={open}
        onClose={() => setOpen(false)}
        title="Editar equipo"
      >
        <EditTeamForm
          teamId={teamId}
          defaultName={defaultName}
          defaultDescription={defaultDescription}
        />
      </DrawerShell>
    </>
  );
}
