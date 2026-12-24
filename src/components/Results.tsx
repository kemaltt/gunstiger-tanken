"use client";

import { List, Map as MapIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Footer } from "@/components/Footer";
import { StationsMap } from "@/components/MapWrapper";
import { StationCard } from "@/components/StationCard";
import { StationList } from "@/components/StationList";
import { Link } from "@/i18n/routing";
import type { Comparison } from "@/lib/comparison";
import { searchHref, type Search } from "@/lib/search";
import type { StationDetails, TankerKoenigStation } from "@/lib/tankerkoenig";

export interface StationResults {
  stations: TankerKoenigStation[];
  center: [number, number] | null;
  comparison: Comparison | null;
}

interface ResultsProps {
  search: Search;
  /** null if the prices are unavailable. */
  results: StationResults | null;
  /** The station whose details are shown instead of the list. */
  detail?: StationDetails | null;
  /** The rendered details. */
  children?: React.ReactNode;
}

export function Results({ search, results, detail, children }: ResultsProps) {
  const t = useTranslations("Results");
  const tInfo = useTranslations("StationInfo");
  const [picked, setPicked] = useState<string>();

  const showsDetail = children !== undefined;
  const stations = results?.stations ?? [];
  const onMap = detail && !stations.some((s) => s.id === detail.id)
    ? [...stations, { ...detail, price: detail[search.type] }]
    : stations;
  const openPrices = stations.flatMap((s) => (s.isOpen && s.price !== null ? [s.price] : []));
  const cheapest = openPrices.length > 0 ? Math.min(...openPrices) : null;
  const selected = stations.find((s) => s.id === picked) ?? stations[0];
  const selectedId = showsDetail && picked === undefined ? detail?.id : selected?.id;
  const cardVisible = selected && (!showsDetail || (picked !== undefined && picked !== detail?.id));

  // Phones show either the list or the map, but both on the details page.
  const mapOnly = !showsDetail && search.view === "map";

  return (
    <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
      <section
        aria-label={t("stations")}
        className={`px-4 pb-24 pt-5 sm:px-6 lg:block lg:w-[420px] lg:shrink-0 lg:overflow-y-auto lg:pb-5 ${mapOnly ? "hidden" : ""}`}
      >
        {showsDetail ? (
          children
        ) : results ? (
          <StationList
            stations={stations}
            comparison={results.comparison}
            cheapest={cheapest}
            search={search}
            selectedId={selectedId}
            onSelect={setPicked}
          />
        ) : (
          <p className="py-10 text-center text-lg">{tInfo("unavailable")}</p>
        )}
        <Footer className="mt-5" />
      </section>

      <section
        aria-label={t("map")}
        className={`relative isolate min-h-[420px] flex-1 overflow-hidden bg-land lg:block ${mapOnly || showsDetail ? "" : "hidden"}`}
      >
        <StationsMap
          stations={onMap}
          center={results?.center ?? null}
          cheapest={cheapest}
          selectedId={selectedId}
          onSelect={setPicked}
        />
        {cardVisible && <StationCard station={selected} search={search} />}
      </section>

      {!showsDetail && stations.length > 0 && (
        <Link
          href={searchHref({ ...search, view: mapOnly ? "list" : "map" })}
          scroll={false}
          className={`z-20 flex min-h-12 items-center gap-2 rounded-full bg-sel px-5 font-bold text-sel-ink shadow-lg lg:hidden ${
            mapOnly ? "absolute right-3 top-[136px]" : "fixed bottom-5 left-1/2 -translate-x-1/2"
          }`}
        >
          {mapOnly ? <List className="h-5 w-5" /> : <MapIcon className="h-5 w-5" />}
          {mapOnly ? t("list") : t("map")}
        </Link>
      )}
    </div>
  );
}
