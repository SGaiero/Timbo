import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { argentinaLocalToIso, todayInArgentina } from "@/core/utils/datetime";
import {
  listVenueBlackoutsBetween,
  type VenueBlackout,
} from "@/features/bookings/data/queries";
import { CourtsWorkspace } from "@/features/venues/components/courts-workspace";
import {
  getVenueById,
  listMyVenues,
  type VenueDetail,
} from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Canchas del complejo" };

function addDays(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

export default async function PanelCourtsPage() {
  const venues = await listMyVenues();
  const details = (
    await Promise.all(venues.map((venue) => getVenueById(venue.id)))
  ).filter((venue): venue is VenueDetail => venue !== null);

  const today = todayInArgentina();
  const fromIso = argentinaLocalToIso(`${today}T00:00`)!;
  const toIso = argentinaLocalToIso(`${addDays(today, 90)}T00:00`)!;
  const blackoutsByVenue = new Map<string, VenueBlackout[]>(
    await Promise.all(
      details.map(
        async (venue) =>
          [
            venue.id,
            await listVenueBlackoutsBetween(venue.id, fromIso, toIso),
          ] as const,
      ),
    ),
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Canchas" />

      {details.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="Primero creá tu complejo"
          description="Desde Agenda podés dar de alta el complejo."
          action={
            <Link
              href="/panel"
              className="inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Ir a Agenda
            </Link>
          }
        />
      ) : (
        details.map((venue) => (
          <CourtsWorkspace
            key={venue.id}
            venueId={venue.id}
            venueName={venue.name}
            venueAddress={venue.address}
            venueCoverUrl={venue.coverUrl}
            showVenueTitle
            courts={venue.courts}
            blackouts={blackoutsByVenue.get(venue.id) ?? []}
          />
        ))
      )}
    </div>
  );
}
