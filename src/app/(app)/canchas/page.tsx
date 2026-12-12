import { MapPin, Search, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
    <div>
      <PageHeader title="Canchas" />

      <form
        action="/canchas"
        className="mb-5 space-y-2.5 rounded-lg border border-line bg-surface p-3 shadow-card"
      >
        {dateParam ? <input type="hidden" name="date" value={dateParam} /> : null}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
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
            className="sm:w-52"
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
            className="sm:w-40"
          >
            <option value="">Toda modalidad</option>
            {FORMATS.map((item) => (
              <option key={item} value={item}>
                Fútbol {item.toUpperCase().replace("F", "")}
              </option>
            ))}
          </Select>
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center rounded-sm bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            Buscar
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
          <Select
            name="surface"
            defaultValue={surfaceParam ?? ""}
            aria-label="Filtrar por superficie"
            className="h-8 w-auto min-w-36 text-xs"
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
            placeholder="Precio máx./h ($)"
            aria-label="Precio máximo por hora"
            className="h-8 w-40 text-xs"
          />
          <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-sm border border-line bg-surface-sunken px-3 text-xs font-medium text-foreground-secondary transition-colors hover:border-line-strong">
            <input
              type="checkbox"
              name="covered"
              value="1"
              defaultChecked={coveredParam}
              className="size-3.5 accent-accent"
            />
            Solo techadas
          </label>
          {filtering ? (
            <Link
              href={dateParam ? `/canchas?date=${dateParam}` : "/canchas"}
              className="ml-auto inline-flex h-8 items-center gap-1 rounded-sm px-2 text-xs font-medium text-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
              Limpiar filtros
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
                className="text-sm font-medium text-accent hover:underline"
              >
                Ver todas
              </Link>
            ) : null
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {venues.map((venue) => (
            <li key={venue.id}>
              <Link
                href={`/canchas/${venue.slug}${dateParam ? `?date=${dateParam}` : ""}`}
                className="group block h-full"
              >
                <Card className="flex h-full flex-col gap-3 transition-colors group-hover:border-line-strong group-hover:bg-surface-raised/40">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-accent-soft text-sm font-bold text-accent">
                        {venue.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold tracking-tight text-foreground">
                          {venue.name}
                        </p>
                        {venue.cityName ? (
                          <p className="truncate text-[11px] uppercase tracking-wider text-muted">
                            {venue.cityName}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    {venue.minPrice !== null ? (
                      <span className="shrink-0 rounded-full bg-surface-raised px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-foreground-secondary ring-1 ring-inset ring-line">
                        Desde {formatARS(venue.minPrice)}/h
                      </span>
                    ) : null}
                  </div>

                  <p className="flex items-center gap-1.5 text-xs text-muted">
                    <MapPin className="size-3.5 shrink-0 text-accent" aria-hidden />
                    <span className="truncate">{venue.address}</span>
                  </p>

                  {venue.formats.length > 0 || venue.hasCovered ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {venue.formats.map((item) => (
                        <FormatBadge key={item} format={item} />
                      ))}
                      {venue.hasCovered ? (
                        <Badge tone="neutral">Techada</Badge>
                      ) : null}
                    </div>
                  ) : null}

                  <span className="mt-auto pt-1 text-xs font-semibold text-accent group-hover:underline">
                    Ver disponibilidad →
                  </span>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
