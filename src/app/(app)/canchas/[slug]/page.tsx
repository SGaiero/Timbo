import { ArrowLeft, Clock, MapPin, Phone, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormatBadge, VenueStatusBadge } from "@/components/domain/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionUser } from "@/core/auth/session";
import { formatARS } from "@/core/utils/format";
import { todayInArgentina, weekdayLabel } from "@/core/utils/datetime";
import { AvailabilityPicker } from "@/features/bookings/components/availability-picker";
import { listMyTeams } from "@/features/teams/data/queries";
import { VenuePhotoGallery } from "@/features/venues/components/venue-photo-gallery";
import { listVenueGalleryUrls } from "@/features/venues/data/gallery";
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
  const [myTeams, galleryUrls] = await Promise.all([
    user ? listMyTeams() : Promise.resolve([]),
    listVenueGalleryUrls(venue.id),
  ]);
  const captainTeams = myTeams.filter((team) => team.role === "captain");
  const today = todayInArgentina();
  const defaultDate =
    date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today ? date : today;
  const isPublished = venue.status === "active";
  const activeCourts = venue.courts.filter((court) => court.isActive);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [venue.name, venue.address, venue.cityName].filter(Boolean).join(", "),
  )}`;

  const uniquePhotos = new Set<string>();
  if (venue.coverUrl) uniquePhotos.add(venue.coverUrl);
  for (const url of galleryUrls) {
    if (url) uniquePhotos.add(url);
  }
  const hasSinglePhoto = uniquePhotos.size === 1;

  const metaItems = (
    <>
      <span className="inline-flex items-center gap-1.5">
        <MapPin className="size-3.5 shrink-0 text-accent" aria-hidden />
        <span>
          {venue.address}
          {venue.cityName ? ` · ${venue.cityName}` : ""}
        </span>
        <Link
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="ml-1 font-medium text-accent hover:underline"
        >
          Mapa
        </Link>
      </span>
      {venue.phone ? (
        <a
          href={`tel:${venue.phone}`}
          className="inline-flex items-center gap-1.5 hover:text-foreground"
        >
          <Phone className="size-3.5 shrink-0 text-accent" aria-hidden />
          {venue.phone}
        </a>
      ) : null}
      <span className="inline-flex items-center gap-1.5">
        <Clock className="size-3.5 shrink-0 text-accent" aria-hidden />
        Cancelación sin cargo hasta {venue.cancellationHours} h antes
      </span>
      {venue.mpConnected && venue.depositPercent < 100 ? (
        <span className="inline-flex w-fit items-center gap-1 rounded-full border border-accent/30 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
          Seña online {venue.depositPercent}%
        </span>
      ) : null}
    </>
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/canchas"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Canchas
        </Link>

        {hasSinglePhoto ? (
          <div className="grid gap-4 rounded-2xl border border-line bg-surface p-3 sm:p-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:items-center md:gap-6">
            <VenuePhotoGallery
              venueName={venue.name}
              coverUrl={venue.coverUrl}
              galleryUrls={galleryUrls}
              variant="single"
            />
            <div className="space-y-3 px-1 pb-1 md:px-0 md:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {venue.name}
                </h1>
                {!isPublished ? <VenueStatusBadge status={venue.status} /> : null}
              </div>
              {venue.description ? (
                <p className="text-sm leading-relaxed text-muted">
                  {venue.description}
                </p>
              ) : null}
              <div className="flex flex-col gap-2 pt-1 text-xs text-muted">
                {metaItems}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <PageHeader
              title={venue.name}
              {...(venue.description ? { description: venue.description } : {})}
              {...(isPublished
                ? {}
                : { action: <VenueStatusBadge status={venue.status} /> })}
              className="mb-0"
            />

            <VenuePhotoGallery
              venueName={venue.name}
              coverUrl={venue.coverUrl}
              galleryUrls={galleryUrls}
            />

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted">
              {metaItems}
            </div>
          </div>
        )}
      </div>

      {!isPublished ? (
        <div className="rounded-lg border border-warning/40 bg-warning-soft px-3.5 py-2.5 text-xs text-warning">
          <p className="font-semibold">Este complejo todavía no está publicado.</p>
          <p className="mt-0.5">
            Solo el staff puede verlo. Publicalo desde el panel para recibir reservas.
          </p>
          {user ? (
            <Link href="/panel/configuracion" className="mt-1.5 inline-block font-semibold underline">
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
        <div className="space-y-5">
          {activeCourts.map((court) => {
            const cheapest = court.rates.length
              ? Math.min(...court.rates.map((rate) => rate.pricePerHour))
              : null;
            const compatibleTeams = captainTeams
              .filter((team) => team.format === court.format)
              .map((team) => ({ id: team.id, name: team.name }));

            return (
              <section
                key={court.id}
                className="overflow-hidden rounded-lg border border-line bg-surface"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-sunken/70 px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {court.photoUrl ? (
                      <div className="size-8 shrink-0 overflow-hidden rounded border border-line bg-surface">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={court.photoUrl}
                          alt={court.name}
                          className="size-full object-cover"
                        />
                      </div>
                    ) : null}
                    <h2 className="text-[13px] font-semibold text-foreground">
                      {court.name}
                    </h2>
                    <FormatBadge format={court.format} />
                    <span className="text-xs text-muted">
                      {surfaceLabels[court.surface] ?? court.surface}
                      {court.isCovered ? " · Techada" : ""}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {cheapest !== null ? (
                      <span className="font-medium tabular-nums text-foreground-secondary">
                        Desde {formatARS(cheapest)}/h
                      </span>
                    ) : (
                      <span className="text-warning">Sin tarifa</span>
                    )}
                    {court.rates.length > 0 ? (
                      <details className="relative">
                        <summary className="cursor-pointer list-none font-medium text-muted hover:text-foreground">
                          Tarifas
                        </summary>
                        <div className="absolute right-0 z-20 mt-2 w-60 rounded-lg border border-line bg-surface p-2.5 shadow-lg">
                          <ul className="space-y-1 text-xs">
                            {court.rates.map((rate) => (
                              <li key={rate.id} className="flex justify-between gap-3">
                                <span className="text-muted">
                                  {weekdayLabel(rate.weekday)} · {rate.startsAt.slice(0, 5)}–
                                  {rate.endsAt.slice(0, 5)}
                                </span>
                                <span className="font-medium tabular-nums text-foreground">
                                  {formatARS(rate.pricePerHour)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </details>
                    ) : null}
                  </div>
                </div>

                <div className="p-3.5">
                  {isPublished ? (
                    <AvailabilityPicker
                      courtId={court.id}
                      courtName={court.name}
                      venueName={venue.name}
                      venueSlug={venue.slug}
                      mpConnected={venue.mpConnected}
                      depositPercent={venue.depositPercent}
                      teams={compatibleTeams}
                      isAuthed={Boolean(user)}
                      defaultDate={defaultDate}
                    />
                  ) : (
                    <p className="text-xs text-muted">
                      Publicá el complejo para habilitar reservas.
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
