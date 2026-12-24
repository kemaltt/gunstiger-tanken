"use client";

import { useLocale, useTranslations } from "next-intl";
import { FavoriteButton } from "@/components/FavoriteButton";
import { LitersSlider } from "@/components/LitersSlider";
import { Price } from "@/components/Price";
import { useSettings } from "@/contexts/SettingsContext";
import { Link } from "@/i18n/routing";
import { centsFromAverage, type Comparison } from "@/lib/comparison";
import { formatAmount, formatPrice, formatTenth } from "@/lib/format";
import { FUELS, searchHref, type Fuel, type Search } from "@/lib/search";
import type { TankerKoenigStation } from "@/lib/tankerkoenig";

interface StationListProps {
  stations: TankerKoenigStation[];
  comparison: Comparison | null;
  cheapest: number | null;
  search: Search;
  selectedId: string | undefined;
  onSelect: (id: string) => void;
}

function Savings({ comparison, cheapest, fuel }: { comparison: Comparison | null; cheapest: number; fuel: Fuel }) {
  const t = useTranslations("Comparison");
  const tResults = useTranslations("Results");
  const locale = useLocale();
  const { liters } = useSettings();
  const savings = comparison ? (comparison.average - comparison.cheapest) * liters : 0;

  return (
    <div className="mt-3 rounded-ui bg-calc px-4 pb-1.5 pt-3.5 text-calc-ink">
      <p className="text-[19px] font-extrabold leading-tight">
        {savings >= 0.1
          ? t("savings", { liters, amount: formatAmount(savings, locale) })
          : tResults("costFrom", { liters, amount: formatAmount(cheapest * liters, locale) })}
      </p>
      <p className="mt-0.5 text-sm">
        {comparison
          ? t("summary", {
              average: formatPrice(comparison.average, locale),
              cheapest: formatPrice(comparison.cheapest, locale),
            })
          : tResults("cheapestLine", { fuel: FUELS[fuel], price: formatPrice(cheapest, locale) })}
      </p>
      <LitersSlider />
    </div>
  );
}

function Note({ station, comparison }: { station: TankerKoenigStation; comparison: Comparison | null }) {
  const t = useTranslations("Comparison");
  const tList = useTranslations("StationList");
  const locale = useLocale();

  if (!station.isOpen) return <span className="text-sub">{tList("closed")}</span>;
  if (station.price === null || !comparison) return <span className="text-sub">{tList("open")}</span>;

  const cents = centsFromAverage(station.price, comparison.average);
  if (Math.abs(cents) < 0.5) return <span className="text-sub">{t("average")}</span>;
  return (
    <span className={cents < 0 ? "text-good" : "text-sub"}>
      {cents < 0 ? "▼" : "▲"}{" "}
      {t(cents < 0 ? "below" : "above", { cents: formatTenth(Math.abs(cents), locale) })}
    </span>
  );
}

export function StationList({ stations, comparison, cheapest, search, selectedId, onSelect }: StationListProps) {
  const t = useTranslations("StationList");
  const tInfo = useTranslations("StationInfo");
  const locale = useLocale();

  // On large screens the first click shows the station on the map, the second one its details.
  const handleClick = (e: React.MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || id === selectedId) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    e.preventDefault();
    onSelect(id);
  };

  const sort = (key: Search["sort"], label: string) => (
    <Link
      href={searchHref({ ...search, sort: key })}
      scroll={false}
      aria-current={search.sort === key ? "true" : undefined}
      className={`flex min-h-11 items-center pr-3 font-bold underline-offset-[6px] ${
        search.sort === key ? "underline decoration-2" : ""
      }`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <h1 className="text-[28px] font-extrabold leading-tight tracking-tight">
        {stations.length === 1 ? t("oneFound") : t("found", { count: stations.length })}
      </h1>

      <div className="segments mt-4">
        {(Object.keys(FUELS) as Fuel[]).map((fuel) => (
          <Link
            key={fuel}
            href={searchHref({ ...search, type: fuel })}
            scroll={false}
            aria-current={fuel === search.type ? "true" : undefined}
            className={`segment ${fuel === search.type ? "segment-on" : ""}`}
          >
            {FUELS[fuel]}
          </Link>
        ))}
      </div>

      {cheapest !== null && <Savings comparison={comparison} cheapest={cheapest} fuel={search.type} />}

      <div className="mb-1 mt-2 flex items-center">
        {sort("price", tInfo("sortPrice"))}
        {sort("dist", tInfo("sortDistance"))}
        <Link
          href={searchHref({ ...search, open: !search.open })}
          scroll={false}
          aria-current={search.open ? "true" : undefined}
          className={`ml-auto flex min-h-11 items-center rounded-ui px-3.5 font-bold ${
            search.open ? "bg-sel text-sel-ink" : "bg-soft"
          }`}
        >
          {tInfo("onlyOpen")}
        </Link>
      </div>

      {stations.length === 0 && <p className="py-10 text-center text-lg text-sub">{t("noStations")}</p>}

      <ul>
        {stations.map((station) => {
          const selected = station.id === selectedId;
          return (
            <li
              key={station.id}
              className={`-mx-3 flex items-center rounded-ui ${selected ? "lg:bg-row-on" : ""}`}
            >
              <Link
                href={searchHref(search, station.id)}
                prefetch={false}
                onClick={(e) => handleClick(e, station.id)}
                className="flex min-h-[68px] min-w-0 flex-1 items-center gap-3 py-2 pl-3 pr-1"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-bold">{station.brand || station.name}</span>
                  <span className="block truncate text-[15px] text-sub">
                    {formatTenth(station.dist, locale)} km · {station.street} {station.houseNumber}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span
                    className={`block text-[25px] font-extrabold leading-tight ${
                      station.isOpen && station.price !== null && station.price === cheapest ? "text-best-ink" : ""
                    }`}
                  >
                    {station.price === null ? (
                      <span className="text-base font-semibold text-sub">{tInfo("noPrice")}</span>
                    ) : (
                      <Price value={station.price} />
                    )}
                  </span>
                  <span className="block text-sm font-semibold">
                    <Note station={station} comparison={comparison} />
                  </span>
                </span>
              </Link>
              <FavoriteButton stationId={station.id} />
            </li>
          );
        })}
      </ul>
    </>
  );
}
