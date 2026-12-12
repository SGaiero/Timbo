import { ArrowLeft, Banknote, Clock, MapPin, Phone, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormatBadge, VenueStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getSessionUser } from "@/core/auth/session";
import { formatARS } from "@/core/utils/format";
import { todayInArgentina, weekdayLabel } from "@/core/utils/datetime";
import { AvailabilityPicker } from "@/features/bookings/components/availability-picker";
import { listMyTeams } from "@/features/teams/data/queries";
import { getVenueBySlug } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Complejo" };

const surfaceLabels: Record<string, string> = {
  synthetic: "Sintético",
  natural: "Césped natural",
  hybrid: "Parquet",
  hard: "Cemento",
};

export default async function VenuePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { slug } = await params;
  const { date } = await searchParams;
  const venue = await getVenueBySlug(slug);
  if (!venue) notFound();

  const user = await getSessionUser();
  const myTeams = user ? await listMyTeams() : [];
  const captainTeams = myTeams.filter((team) => team.role === "captain");
  const today = todayInArgentina();
  const defaultDate =
    date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today;
  const isPublished = venue.status === "active";
  const activeCourts = venue.courts.filter((court) => court.isActive);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [venue.name, venue.address, venue.cityName].filter(Boolean).join(", "),
  )}`;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/canchas"
          className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Canchas
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl font-bold tracking-tight">{venue.name}</h1>
          {isPublished ? null : <VenueStatusBadge status={venue.status} />}
        </div>

        <div className="mt-2 flex flex-col gap-1.5 text-sm text-muted">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0 text-accent" aria-hidden />
              {venue.address}
              {venue.cityName ? ` · ${venue.cityName}` : ""}
            </span>
            <Link
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-accent hover:underline"
            >
              Ver en el mapa
            </Link>
          </p>
          {venue.phone ? (
            <p className="flex items-center gap-1.5">
              <Phone className="size-4 shrink-0 text-accent" aria-hidden />
              <a href={`tel:${venue.phone}`} className="hover:underline">
                {venue.phone}
              </a>
            </p>
          ) : null}
          <p className="flex items-center gap-1.5">
            <Clock className="size-4 shrink-0 text-accent" aria-hidden />
            Cancelación sin cargo hasta {venue.cancellationHours} h antes
          </p>
        </div>

        {venue.description ? (
          <p className="mt-3 text-sm text-foreground-secondary">{venue.description}</p>
        ) : null}
      </div>

      {!isPublished ? (
        <div className="rounded-md border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning">
          <p className="font-semibold">Este complejo todavía no está publicado.</p>
          <p className="mt-0.5">Solo el staff puede verlo. Publicalo desde el panel para recibir reservas.</p>
          {user ? (
            <Link href="/panel/configuracion" className="mt-2 inline-block font-semibold underline">
              Ir al panel
            </Link>
          ) : null}
        </div>
      ) : null}

      {activeCourts.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="Sin canchas activas"
          description="El complejo todavía no cargó canchas disponibles para reservar."
        />
      ) : (
        <div className="space-y-4">
          {activeCourts.map((court) => {
            const baseRate = court.rates.filter((rate) => rate.weekday === null);
            const cheapest = court.rates.length
              ? Math.min(...court.rates.map((rate) => rate.pricePerHour))
              : null;
            const compatibleTeams = captainTeams
              .filter((team) => team.format === court.format)
              .map((team) => ({ id: team.id, name: team.name }));

            return (
              <Card key={court.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>{court.name}</CardTitle>
                    <FormatBadge format={court.format} />
                    <span className="text-xs text-muted">
                      {surfaceLabels[court.surface] ?? court.surface}
                      {court.isCovered ? " · Techada" : ""}
                    </span>
                  </div>
                  {cheapest !== null ? (
                    <p className="flex items-center gap-1.5 text-sm text-muted">
                      <Banknote className="size-4 text-accent" aria-hidden />
                      Desde {formatARS(cheapest)} / hora
                      {baseRate.length > 0 ? " (tarifa base)" : ""}
                    </p>
                  ) : (
                    <p className="text-sm text-warning">Sin tarifa configurada</p>
                  )}
                </CardHeader>

                <CardContent>
                  {court.rates.length > 0 ? (
                    <details className="rounded-sm bg-surface-sunken px-3 py-2 text-xs text-muted">
                      <summary className="cursor-pointer font-medium text-foreground-secondary">
                        Ver tarifas
                      </summary>
                      <ul className="mt-2 space-y-1">
                        {court.rates.map((rate) => (
                          <li key={rate.id} className="flex justify-between gap-3">
                            <span>
                              {weekdayLabel(rate.weekday)} · {rate.startsAt.slice(0, 5)}–
                              {rate.endsAt.slice(0, 5)}
                            </span>
                            <span className="font-medium text-foreground">
                              {formatARS(rate.pricePerHour)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}

                  {isPublished ? (
                    <AvailabilityPicker
                      courtId={court.id}
                      courtName={court.name}
                      venueName={venue.name}
                      venueSlug={venue.slug}
                      mpConnected={venue.mpConnected}
                      teams={compatibleTeams}
                      isAuthed={Boolean(user)}
                      defaultDate={defaultDate}
                    />
                  ) : (
                    <p className="text-sm text-muted">
                      Publicá el complejo para habilitar reservas.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
