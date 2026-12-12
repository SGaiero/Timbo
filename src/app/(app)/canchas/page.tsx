import { MapPin, Search, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
  { value: "natural", label: "Natural" },
  { value: "hybrid", label: "Híbrido" },
  { value: "hard", label: "Duro" },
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
      <PageHeader
        eyebrow="Reservá en segundos"
        title="Canchas"
        description="Complejos publicados, con disponibilidad real y precio transparente."
      />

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
            className="inline-flex h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            Buscar
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
          <Select
            name="surface"
            defaultValue={surfaceParam ?? ""}
            aria-label="Filtrar por superficie"
            className="h-9 w-auto min-w-36 text-xs"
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
            className="h-9 w-40 text-xs"
          />
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-sm border border-line bg-surface-sunken px-3 text-xs font-medium text-foreground-secondary">
            <input
              type="checkbox"
              name="covered"
              value="1"
              defaultChecked={coveredParam}
              className="size-4 accent-accent"
            />
            Solo techadas
          </label>
          {filtering ? (
            <Link
              href={dateParam ? `/canchas?date=${dateParam}` : "/canchas"}
              className="ml-auto inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted hover:text-foreground"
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
                      {venue.minPrice !== null
                        ? `Desde ${formatARS(venue.minPrice)}/h`
                        : "Reservar"}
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
                    {venue.formats.length > 0 || venue.hasCovered ? (
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {venue.formats.map((item) => (
                          <FormatBadge key={item} format={item} />
                        ))}
                        {venue.hasCovered ? (
                          <Badge tone="neutral">Techada</Badge>
                        ) : null}
                      </div>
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
