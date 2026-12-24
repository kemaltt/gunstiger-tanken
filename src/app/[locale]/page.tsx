import { getTranslations } from 'next-intl/server';
import { SearchForm } from "@/components/SearchForm";
import Image from "next/image";
import { Suspense } from "react";

import { headers } from "next/headers";
import { StationList } from "@/components/StationList";
import { StationDetail } from "@/components/StationDetail";
import { geocodeAddress } from "@/lib/geocoding";
import { comparePrices } from "@/lib/comparison";
import { getPriceHistory } from "@/lib/price-history";
import { checkMemoryLimit, getClientIp } from "@/lib/rate-limit";
import { parseSearch, type Search } from "@/lib/search";
import { getStationDetail, getStations } from "@/lib/tankerkoenig";
import { isStationId } from "@/lib/validation";

async function findStations(search: Search) {
  const position =
    search.lat !== undefined && search.lng !== undefined && !search.q
      ? { lat: search.lat, lon: search.lng }
      : await geocodeAddress(search.q!);
  if (!position) return { stations: [], comparison: null, center: [0, 0] as [number, number] };

  const all = await getStations(position.lat, position.lon, "all", search.r);
  const priced = all.map((station) => ({ ...station, price: station[search.type] }));
  const comparison = comparePrices(priced);
  const stations = priced.filter((station) => !search.open || station.isOpen);
  // The API already sorts by distance.
  if (search.sort === "price") {
    stations.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  }
  return { stations, comparison, center: [position.lat, position.lon] as [number, number] };
}

async function loadContent(search: Search, id: string | undefined) {
  const ip = getClientIp(await headers());
  if (!checkMemoryLimit(`page:${ip}`, { max: 60, windowSeconds: 60 })) return null;

  try {
    if (!id) return await findStations(search);
    const [station, history] = await Promise.all([getStationDetail(id), getPriceHistory(id)]);
    return { station, history };
  } catch {
    return null; // Already logged where it failed.
  }
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations('HomePage');
  const tInfo = await getTranslations('StationInfo');
  const params = await searchParams;
  const search = parseSearch(params);
  const id = isStationId(params.id) ? params.id : undefined;
  const isSearch = Boolean(id || search.q || search.lat !== undefined);
  const content = isSearch ? await loadContent(search, id) : null;

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-col">
      {/* Background Image covering the entire page */}
      <div className="fixed inset-0 -z-10">
         <Image 
           src="/hero-bg2.png" 
           alt="Background" 
           fill 
           className="object-cover brightness-75" 
           priority
         />
      </div>

      {/* Hero Section */}
      <div className={`relative flex flex-col items-center justify-center px-4 py-10 text-center transition-all duration-500 ${isSearch ? 'min-h-[40vh]' : 'flex-1'}`}>
        <div className="relative z-10 w-full max-w-4xl">
          <h1 className="mb-2 text-3xl font-bold text-white sm:text-5xl">
            {t('title')}
          </h1>
          <h2 className="mb-10 text-xl font-medium text-gray-200 sm:text-2xl">
            {t('subtitle')}
          </h2>
          
          <div className="flex justify-center">
            <Suspense fallback={<div className="h-14 w-full max-w-4xl animate-pulse rounded-lg bg-white/20" />}>
              <SearchForm />
            </Suspense>
          </div>
        </div>
      </div>

      {/* Content Section (Results or Features) */}
      <div className="w-full bg-black/30 backdrop-blur-sm">
        <div className="container mx-auto min-h-[50vh] px-4 py-8">
          {isSearch ? (
            // Search Results Mode
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {content === null ? (
                <p className="py-10 text-center text-xl text-white">{tInfo('unavailable')}</p>
              ) : "station" in content ? (
                <StationDetail station={content.station} history={content.history} search={search} />
              ) : (
                <StationList stations={content.stations} center={content.center} comparison={content.comparison} search={search} />
              )}
            </div>
          ) : (
            // Default Features Mode
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 text-center py-12">
              <div className="p-6 rounded-xl bg-white/10 backdrop-blur-md border border-white/20">
                <div className="mb-4 text-3xl font-bold text-white">15k+</div>
                <div className="text-gray-200">{t('features.stations')}</div>
              </div>
              <div className="p-6 rounded-xl bg-white/10 backdrop-blur-md border border-white/20">
                <div className="mb-4 text-3xl font-bold text-white">Live</div>
                <div className="text-gray-200">{t('features.live')}</div>
              </div>
              <div className="p-6 rounded-xl bg-white/10 backdrop-blur-md border border-white/20">
                <div className="mb-4 text-3xl font-bold text-white">Gratis</div>
                <div className="text-gray-200">{t('features.free')}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
