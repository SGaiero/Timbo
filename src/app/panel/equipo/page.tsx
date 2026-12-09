import { ShieldCheck, UserCog, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { formatDate } from "@/core/utils/format";
import { listMyVenues, listVenueStaff } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Equipo del complejo" };

export default async function PanelStaffPage() {
  const venues = await listMyVenues();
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
          description="Cuando crees tu complejo vas a poder ver acá a las personas con acceso."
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
        sections.map(({ venue, staff }) => (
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
            <CardContent>
              {staff.length === 0 ? (
                <p className="text-sm text-muted">Sin staff cargado.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {staff.map((member) => (
                    <li
                      key={member.profileId}
                      className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2">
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
                      <Badge tone={member.role === "owner" ? "accent" : "neutral"}>
                        {member.role === "owner" ? (
                          <span className="inline-flex items-center gap-1">
                            <UserCog className="size-3" aria-hidden />
                            Dueño
                          </span>
                        ) : (
                          "Manager"
                        )}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))
      )}

      <p className="rounded-md border border-line bg-surface px-4 py-3 text-xs text-muted">
        Por ahora la gestión de staff se hace desde el panel de Supabase. Cuando el
        complejo necesite sumar encargados, esta pantalla va a permitir enviar
        invitaciones.
      </p>
    </div>
  );
}
