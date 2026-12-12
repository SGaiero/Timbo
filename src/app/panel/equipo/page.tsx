import { ShieldCheck, UserCog, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
        eyebrow="Operación"
        title="Equipo del complejo"
        description="Quiénes pueden gestionar canchas, tarifas y reservas."
      />

      {venues.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Todavía no tenés complejo"
          description="Cuando crees tu complejo vas a poder gestionar acá a las personas con acceso."
          action={
            <Link
              href="/panel"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Ir a la agenda
            </Link>
          }
        />
      ) : (
        sections.map(({ venue, staff }) => {
          const isOwner = venue.role === "owner";
          return (
            <Card key={venue.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-accent" aria-hidden />
                  {venue.name}
                </CardTitle>
                <p className="text-xs text-muted">
                  {staff.length} persona{staff.length === 1 ? "" : "s"} con acceso
                </p>
              </CardHeader>
              <CardContent className="gap-5">
                {staff.length === 0 ? (
                  <p className="text-sm text-muted">Sin staff cargado.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {staff.map((member) => {
                      const canRemove =
                        isOwner && member.profileId !== user?.id;
                      return (
                        <li
                          key={member.profileId}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="grid size-8 place-items-center rounded-full bg-surface-raised text-xs font-bold">
                              {member.fullName.charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <p className="text-sm font-medium">{member.fullName}</p>
                              <p className="text-xs text-muted">
                                Desde {formatDate(member.since)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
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

                {isOwner ? (
                  <div className="border-t border-line pt-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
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
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
