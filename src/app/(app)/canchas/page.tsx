import { ChevronRight, MapPin, Search, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { formatARS } from "@/core/utils/format";
import { listCities } from "@/features/profile/data/queries";
import { listActiveVenues } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Canchas" };

const FORMATS = ["f5", "f7", "f8", "f11"] as const;
const SURFACES = [
  { value: "synthetic", label: "Sintético" },
  { value: "natural", label: "Césped natural" },
  { value: "hybrid", label: "Parquet" },
  { value: "hard", label: "Cemento" },
] as const;

export default async function VenuesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    city?: string;
    date?: string;
    format?: string;
    surface?: string;
    covered?: string;
    maxPrice?: string;
  }>;
}) {
  const { q, city, date, format, surface, covered, maxPrice } =
    await searchParams;
  const cityId = city ? Number(city) : undefined;
  const dateParam =
    date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
  const formatParam = FORMATS.find((item) => item === format);
  const surfaceParam = SURFACES.find((item) => item.value === surface)?.value;
  const coveredParam = covered === "1" || covered === "true";
  const parsedMaxPrice = maxPrice ? Number(maxPrice) : undefined;
  const maxPriceParam =
    parsedMaxPrice && Number.isFinite(parsedMaxPrice) && parsedMaxPrice > 0
      ? parsedMaxPrice
      : undefined;

  const [venues, cities] = await Promise.all([
    listActiveVenues({
      ...(q?.trim() ? { query: q.trim() } : {}),
      ...(cityId && Number.isFinite(cityId) ? { cityId } : {}),
      ...(formatParam ? { format: formatParam } : {}),
      ...(surfaceParam ? { surface: surfaceParam } : {}),
      ...(coveredParam ? { covered: true } : {}),
      ...(maxPriceParam !== undefined ? { maxPrice: maxPriceParam } : {}),
    }),
    listCities(),
  ]);

  const filtering = Boolean(
    q?.trim() ||
      (cityId && Number.isFinite(cityId)) ||
      formatParam ||
      surfaceParam ||
      coveredParam ||
      maxPriceParam !== undefined,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Canchas"
        description={`${venues.length} complejo${venues.length === 1 ? "" : "s"} disponible${venues.length === 1 ? "" : "s"}`}
      />

      <form action="/canchas" className="space-y-2.5">
        {dateParam ? <input type="hidden" name="date" value={dateParam} /> : null}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <Input
              name="q"
              defaultValue={q ?? ""}
              placeholder="Buscar complejo..."
              aria-label="Buscar complejo"
              className="h-8 pl-8 text-xs"
            />
          </div>
          <Select
            name="city"
            defaultValue={city ?? ""}
            aria-label="Filtrar por ciudad"
            className="h-8 text-xs sm:w-44"
          >
            <option value="">Todas las ciudades</option>
            {cities.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select
            name="format"
            defaultValue={formatParam ?? ""}
            aria-label="Filtrar por modalidad"
            className="h-8 text-xs sm:w-36"
          >
            <option value="">Modalidad</option>
            {FORMATS.map((item) => (
              <option key={item} value={item}>
                Fútbol {item.toUpperCase().replace("F", "")}
              </option>
            ))}
          </Select>
          <Select
            name="surface"
            defaultValue={surfaceParam ?? ""}
            aria-label="Filtrar por superficie"
            className="h-8 text-xs sm:w-36"
          >
            <option value="">Cualquier piso</option>
            {SURFACES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
          <Input
            name="maxPrice"
            type="number"
            min={0}
            step={1000}
            defaultValue={maxPriceParam ?? ""}
            placeholder="Máx. $/h"
            aria-label="Precio máximo por hora"
            className="h-8 text-xs sm:w-28"
          />
          <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-foreground-secondary hover:border-line-strong">
            <input
              type="checkbox"
              name="covered"
              value="1"
              defaultChecked={coveredParam}
              className="size-3.5 accent-accent"
            />
            Techada
          </label>
          <button
            type="submit"
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            Filtrar
          </button>
          {filtering ? (
            <Link
              href={dateParam ? `/canchas?date=${dateParam}` : "/canchas"}
              className="inline-flex h-8 shrink-0 items-center gap-1 px-2 text-xs font-medium text-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
              Limpiar
            </Link>
          ) : null}
        </div>
      </form>

      {venues.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={filtering ? "No encontramos canchas" : "Todavía no hay canchas"}
          description={
            filtering
              ? "Probá sacando algún filtro o cambiando de ciudad."
              : "Cuando los complejos se publiquen van a aparecer acá."
          }
          action={
            filtering ? (
              <Link
                href="/canchas"
                className="text-xs font-medium text-accent hover:underline"
              >
                Ver todas
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-muted">
            <span>Complejo</span>
            <span>Tarifa desde</span>
          </div>
          <ul className="divide-y divide-line">
            {venues.map((venue) => (
              <li key={venue.id}>
                <Link
                  href={`/canchas/${venue.slug}${dateParam ? `?date=${dateParam}` : ""}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-surface-raised/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {venue.coverUrl ? (
                      <div className="size-11 shrink-0 overflow-hidden rounded-md border border-line bg-surface-sunken">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={venue.coverUrl}
                          alt={venue.name}
                          className="size-full object-cover"
                        />
                      </div>
                    ) : (
                      <span className="size-1.5 shrink-0 rounded-full bg-accent" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-foreground">
                          {venue.name}
                        </span>
                        {venue.cityName ? (
                          <span className="text-xs text-muted">
                            {venue.cityName}
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-muted">{venue.address}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="hidden items-center gap-1 sm:flex">
                      {venue.formats.map((item) => (
                        <FormatBadge key={item} format={item} />
                      ))}
                      {venue.hasCovered ? (
                        <Badge tone="neutral">Techada</Badge>
                      ) : null}
                    </div>
                    {venue.minPrice !== null ? (
                      <span className="text-xs font-semibold tabular-nums text-foreground">
                        {formatARS(venue.minPrice)}
                        <span className="font-normal text-muted">/h</span>
                      </span>
                    ) : null}
                    <ChevronRight className="size-3.5 text-muted" aria-hidden />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
