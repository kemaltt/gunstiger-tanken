import { useTranslations } from "next-intl";
import { FavoriteButton } from "./FavoriteButton";
import MapWrapper from "./MapWrapper";
import { Link } from "@/i18n/routing";
import { FUELS, searchHref, type Fuel, type Search } from "@/lib/search";
import type { TankerKoenigStation } from "@/lib/tankerkoenig";

interface StationListProps {
  stations: TankerKoenigStation[];
  center: [number, number];
  search: Search;
}

function Price({ value }: { value: number }) {
  // German pumps show the third decimal raised; format first to avoid float errors.
  const text = value.toFixed(3);
  return (
    <div className="flex items-start">
      <span className="text-4xl font-bold leading-none">{text.slice(0, -1)}</span>
      <span className="mt-1 text-xl font-bold leading-none">{text.slice(-1)}</span>
    </div>
  );
}

export function StationList({ stations, center, search }: StationListProps) {
  const t = useTranslations('StationList');
  const tInfo = useTranslations('StationInfo');

  const toggle = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`rounded-full px-3 py-1 text-sm font-medium ${
        active ? "bg-white text-[#003050]" : "bg-white/10 text-white hover:bg-white/20"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4 pb-20">
      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white/10 px-4 py-3 backdrop-blur-sm">
        <h2 className="text-lg font-semibold text-white">
          {stations.length === 1 ? t('oneFound') : t('found', {count: stations.length})}
        </h2>
        <div className="flex flex-wrap gap-2">
          {toggle(searchHref({ ...search, sort: "price" }), tInfo('sortPrice'), search.sort === "price")}
          {toggle(searchHref({ ...search, sort: "dist" }), tInfo('sortDistance'), search.sort === "dist")}
          {toggle(searchHref({ ...search, open: !search.open }), tInfo('onlyOpen'), search.open)}
          {toggle(searchHref({ ...search, view: search.view === "map" ? "list" : "map" }), tInfo('map'), search.view === "map")}
        </div>
      </div>

      {stations.length === 0 && (
        <p className="py-10 text-center text-xl text-white">{t('noStations')}</p>
      )}

      {search.view === "map" && stations.length > 0 && (
        <div className="h-[60vh] overflow-hidden rounded-lg">
          <MapWrapper stations={stations} center={center} zoom={13} />
        </div>
      )}

      {search.view === "list" && stations.map((station) => (
        <div
          key={station.id}
          className="relative flex items-stretch overflow-hidden rounded-lg bg-white shadow-md transition-transform hover:scale-[1.01]"
        >
          <Link
            href={searchHref(search, station.id)}
            scroll={false}
            prefetch={false}
            className="flex min-w-0 flex-1 items-stretch"
          >
            {/* Price Section */}
            <div className="flex w-32 shrink-0 flex-col items-center justify-center bg-gray-50 p-4 text-[#003050]">
              {station.price === null ? (
                <span className="text-center text-sm text-gray-500">{tInfo('noPrice')}</span>
              ) : (
                <Price value={station.price} />
              )}
              <div className="mt-1 text-xs text-gray-500">{FUELS[search.type]}</div>
            </div>

            {/* Info Section */}
            <div className="flex min-w-0 flex-1 flex-col justify-center p-4">
              <h3 className="text-xl font-bold text-[#003050]">{station.brand || station.name}</h3>
              <div className="text-sm text-gray-600">
                {station.street} {station.houseNumber}
              </div>
              <div className="text-sm text-gray-600">
                {station.postCode} {station.place}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-gray-500">
                <span className={`font-bold ${station.isOpen ? "text-green-600" : "text-red-600"}`}>
                  {station.isOpen ? t('open') : t('closed')}
                </span>
                {(Object.keys(FUELS) as Fuel[])
                  .filter((fuel) => fuel !== search.type && station[fuel] !== null)
                  .map((fuel) => (
                    <span key={fuel}>{FUELS[fuel]} {station[fuel]!.toFixed(3)}</span>
                  ))}
              </div>
            </div>

            {/* Distance Section */}
            <div className="flex w-20 shrink-0 flex-col items-center justify-center p-2 text-[#003050]">
              <div className="font-bold">{station.dist.toFixed(1)} km</div>
            </div>
          </Link>

          {/* Favorite Button */}
          <div className="flex items-center pr-4">
            <FavoriteButton stationId={station.id} size="sm" />
          </div>
        </div>
      ))}
    </div>
  );
}
