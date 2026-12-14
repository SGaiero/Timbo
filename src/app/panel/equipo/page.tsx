import { UserCog, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionUser } from "@/core/auth/session";
import { formatDate } from "@/core/utils/format";
import {
  AddVenueStaffForm,
  RemoveVenueStaffButton,
} from "@/features/venues/components/venue-staff-controls";
import { listMyVenues, listVenueStaff } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Equipo del complejo" };

export default async function PanelStaffPage() {
  const [user, venues] = await Promise.all([getSessionUser(), listMyVenues()]);
  const sections = await Promise.all(
    venues.map(async (venue) => ({
      venue,
      staff: await listVenueStaff(venue.id),
    })),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff"
        description="Personas con acceso para administrar canchas y reservas."
      />

      {venues.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Todavía no tenés complejo"
          description="Cuando crees tu complejo vas a poder gestionar acá a las personas con acceso."
          action={
            <Link
              href="/panel"
              className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-contrast"
            >
              Ir a la agenda
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {sections.map(({ venue, staff }) => {
            const isOwner = venue.role === "owner";
            return (
              <section
                key={venue.id}
                className="overflow-hidden rounded-lg border border-line bg-surface"
              >
                <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    {venue.name} ({staff.length})
                  </span>
                </div>

                {staff.length === 0 ? (
                  <p className="px-3.5 py-6 text-center text-xs text-muted">
                    Sin staff cargado.
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {staff.map((member) => {
                      const canRemove =
                        isOwner && member.profileId !== user?.id;
                      return (
                        <li
                          key={member.profileId}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-raised text-[11px] font-semibold text-foreground">
                              {member.fullName.charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-medium text-foreground">
                                {member.fullName}
                              </p>
                              <p className="text-xs text-muted">
                                Desde {formatDate(member.since)}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Badge
                              tone={member.role === "owner" ? "accent" : "neutral"}
                            >
                              {member.role === "owner" ? (
                                <span className="inline-flex items-center gap-1">
                                  <UserCog className="size-3" aria-hidden />
                                  Dueño
                                </span>
                              ) : (
                                "Manager"
                              )}
                            </Badge>
                            {canRemove ? (
                              <RemoveVenueStaffButton
                                venueId={venue.id}
                                profileId={member.profileId}
                                fullName={member.fullName}
                              />
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="border-t border-line bg-surface-sunken/40 px-3.5 py-3">
                  {isOwner ? (
                    <div className="space-y-2.5">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                        Sumar encargado o dueño
                      </p>
                      <AddVenueStaffForm venueId={venue.id} />
                    </div>
                  ) : (
                    <p className="text-xs text-muted">
                      Solo el dueño del complejo puede agregar o quitar personas del
                      equipo.
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
