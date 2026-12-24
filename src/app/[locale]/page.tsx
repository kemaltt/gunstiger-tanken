import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Footer } from "@/components/Footer";
import { Results, type StationResults } from "@/components/Results";
import { SiteHeader } from "@/components/SiteHeader";
import { StartScreen } from "@/components/StartScreen";
import { StationDetail } from "@/components/StationDetail";
import { Link } from "@/i18n/routing";
import { comparePrices } from "@/lib/comparison";
import { geocodeAddress } from "@/lib/geocoding";
import { getPriceHistory } from "@/lib/price-history";
import { checkMemoryLimit, getClientIp } from "@/lib/rate-limit";
import { parseSearch, searchHref, type Search } from "@/lib/search";
import { getStationDetail, getStations } from "@/lib/tankerkoenig";
import { isStationId } from "@/lib/validation";

async function findStations(search: Search): Promise<StationResults> {
  const position =
    search.lat !== undefined && search.lng !== undefined && !search.q
      ? { lat: search.lat, lon: search.lng }
      : search.q
        ? await geocodeAddress(search.q)
        : null;
  if (!position) return { stations: [], comparison: null, center: null };

  const all = await getStations(position.lat, position.lon, "all", search.r);
  const priced = all.map((station) => ({ ...station, price: station[search.type] }));
  const comparison = comparePrices(priced);
  const stations = priced.filter((station) => !search.open || station.isOpen);
  // Open stations first. The API already sorts by distance.
  stations.sort(
    (a, b) =>
      Number(b.isOpen) - Number(a.isOpen) ||
      (search.sort === "price" ? (a.price ?? Infinity) - (b.price ?? Infinity) || 0 : 0)
  );
  return { stations, comparison, center: [position.lat, position.lon] };
}

async function loadContent(search: Search, id: string | undefined) {
  const ip = getClientIp(await headers());
  if (!checkMemoryLimit(`page:${ip}`, { max: 60, windowSeconds: 60 })) {
    return { results: null, station: null, history: [] };
  }

  // Failures are already logged where they happen.
  const [results, station, history] = await Promise.all([
    findStations(search).catch(() => null),
    id ? getStationDetail(id).catch(() => null) : null,
    id ? getPriceHistory(id) : [],
  ]);
  return { results, station, history };
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search = parseSearch(params);
  const id = isStationId(params.id) ? params.id : undefined;

  if (!id && !search.q && search.lat === undefined) {
    return (
      <>
        <StartScreen />
        <Footer className="flex min-h-12 flex-wrap items-center justify-center gap-x-1 px-4 py-2 text-center" />
      </>
    );
  }

  const { results, station, history } = await loadContent(search, id);
  const t = await getTranslations("Results");
  const tInfo = await getTranslations("StationInfo");

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <SiteHeader search />
      {id ? (
        <Results key={id} search={search} results={results} detail={station}>
          {(search.q || search.lat !== undefined) && (
            <Link href={searchHref(search)} className="btn-text mb-1">{t("back")}</Link>
          )}
          {station ? (
            <StationDetail
              station={station}
              dist={results?.stations.find((s) => s.id === id)?.dist}
              history={history}
              search={search}
            />
          ) : (
            <p className="py-10 text-center text-lg">{tInfo("unavailable")}</p>
          )}
        </Results>
      ) : (
        <Results search={search} results={results} />
      )}
    </div>
  );
}
