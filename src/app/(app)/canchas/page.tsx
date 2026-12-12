import { MapPin, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { listCities } from "@/features/profile/data/queries";
import { listActiveVenues } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Canchas" };

export default async function VenuesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string; date?: string }>;
}) {
  const { q, city, date } = await searchParams;
  const cityId = city ? Number(city) : undefined;
  const dateParam =
    date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
  const [venues, cities] = await Promise.all([
    listActiveVenues(q, Number.isFinite(cityId) ? cityId : undefined),
    listCities(),
  ]);

  const filtering = Boolean(q?.trim() || cityId);

  return (
    <div>
      <PageHeader
        eyebrow="Reservá en segundos"
        title="Canchas"
        description="Complejos publicados, con disponibilidad real y precio transparente."
      />

      <form
        action="/canchas"
        className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        {dateParam ? <input type="hidden" name="date" value={dateParam} /> : null}
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <Input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Buscar complejo por nombre"
            aria-label="Buscar complejo"
            className="pl-9"
          />
        </div>
        <Select
          name="city"
          defaultValue={city ?? ""}
          aria-label="Filtrar por ciudad"
          className="sm:w-56"
        >
          <option value="">Todas las ciudades</option>
          {cities.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </Select>
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
        >
          Buscar
        </button>
      </form>

      {venues.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={filtering ? "No encontramos canchas" : "Todavía no hay canchas"}
          description={
            filtering
              ? "Probá con otro nombre o ampliá la ciudad."
              : "Cuando los complejos se publiquen van a aparecer acá."
          }
          action={
            filtering ? (
              <Link
                href="/canchas"
                className="text-sm font-medium text-accent hover:underline"
              >
                Ver todas
              </Link>
            ) : null
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {venues.map((venue) => (
            <li key={venue.id}>
              <Link
                href={`/canchas/${venue.slug}${dateParam ? `?date=${dateParam}` : ""}`}
                className="group block h-full"
              >
                <Card className="flex h-full flex-col overflow-hidden transition-colors group-hover:border-line-strong">
                  <div
                    aria-hidden
                    className="flex h-24 items-end justify-between bg-gradient-to-br from-accent/25 via-accent/10 to-transparent px-4 pb-3"
                  >
                    <span className="grid size-11 place-items-center rounded-xl bg-accent text-lg font-black text-accent-contrast shadow-card">
                      {venue.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="rounded-full bg-surface/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-foreground-secondary backdrop-blur">
                      Reservar
                    </span>
                  </div>
                  <CardContent className="flex flex-1 flex-col gap-1.5">
                    <p className="text-base font-semibold tracking-tight">
                      {venue.name}
                    </p>
                    <p className="flex items-center gap-1.5 text-sm text-muted">
                      <MapPin className="size-3.5 shrink-0 text-accent" aria-hidden />
                      {venue.address}
                    </p>
                    {venue.cityName ? (
                      <p className="text-xs uppercase tracking-wide text-muted">
                        {venue.cityName}
                      </p>
                    ) : null}
                    <span className="mt-auto pt-3 text-sm font-semibold text-accent">
                      Ver disponibilidad →
                    </span>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
