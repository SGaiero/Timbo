import { CalendarDays, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { formatARS, formatDateTime } from "@/core/utils/format";
import { whatsappLink } from "@/core/utils/whatsapp";
import { VenueBookingActions } from "@/features/bookings/components/venue-booking-actions";
import {
  listVenueBookings,
  type VenueBookingListItem,
} from "@/features/bookings/data/queries";
import { listMyVenues } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Reservas del complejo" };

export default async function PanelBookingsPage() {
  const venues = await listMyVenues();
  const sections = await Promise.all(
    venues.map(async (venue) => ({
      venue,
      bookings: await listVenueBookings(venue.id),
    })),
  );
  const total = sections.reduce((count, section) => count + section.bookings.length, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operación"
        title="Reservas"
        description="Confirmá, cancelá y seguí la agenda de todas tus canchas."
      />

      {total === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Todavía no hay reservas"
          description="Cuando el complejo esté publicado y tenga canchas, las reservas aparecen acá."
          action={
            <Link
              href="/panel/configuracion"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Publicar complejo
            </Link>
          }
        />
      ) : (
        sections.map(({ venue, bookings }) =>
          bookings.length === 0 ? null : (
            <section key={venue.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold tracking-tight">{venue.name}</h2>
                <span className="text-xs text-muted">{bookings.length} reservas</span>
              </div>
              <ul className="space-y-2">
                {bookings.map((booking) => (
                  <BookingRow key={booking.id} booking={booking} />
                ))}
              </ul>
            </section>
          ),
        )
      )}
    </div>
  );
}

function BookingRow({ booking }: { booking: VenueBookingListItem }) {
  const started = new Date(booking.startsAt).getTime() <= Date.now();
  const playerFirstName = booking.playerName?.trim().split(/\s+/)[0] ?? "equipo";
  const whatsapp = booking.playerPhone
    ? whatsappLink(
        booking.playerPhone,
        `Hola ${playerFirstName}, te escribo de ${booking.venueName} por la reserva del ${formatDateTime(booking.startsAt)}.`,
      )
    : null;

  return (
    <li>
      <Card>
        <CardContent className="gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold">
                {booking.courtName}
                {booking.teamName
                  ? ` · ${booking.teamName}`
                  : booking.playerName
                    ? ` · ${booking.playerName}`
                    : " · Reserva personal"}
              </p>
              <p className="text-xs text-muted">
                {formatDateTime(booking.startsAt)} · {formatARS(booking.priceTotal)}
                {booking.teamName && booking.playerName
                  ? ` · reservó ${booking.playerName}`
                  : ""}
              </p>
            </div>
            <BookingStatusBadge status={booking.status} />
          </div>

          {booking.notes ? (
            <p className="rounded-sm bg-surface-sunken px-2.5 py-1.5 text-xs text-muted">
              {booking.notes}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-2">
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft"
              >
                <MessageCircle className="size-3.5" aria-hidden />
                WhatsApp
              </a>
            ) : null}
            <VenueBookingActions
              bookingId={booking.id}
              status={booking.status}
              started={started}
            />
          </div>
        </CardContent>
      </Card>
    </li>
  );
}
