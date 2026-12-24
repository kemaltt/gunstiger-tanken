import { X } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ComplaintForm } from "@/components/ComplaintForm";
import { FavoriteButtonFull } from "@/components/FavoriteButtonFull";
import { NavigationDropdown } from "@/components/NavigationDropdown";
import { PriceHistory } from "@/components/PriceHistory";
import { StationMap } from "@/components/StationMap";
import { Link } from "@/i18n/routing";
import type { PricePeriod } from "@/lib/price-history";
import { FUELS, searchHref, type Fuel, type Search } from "@/lib/search";
import type { StationDetails } from "@/lib/tankerkoenig";

interface StationDetailProps {
  station: StationDetails;
  history: PricePeriod[];
  search: Search;
}

export async function StationDetail({ station, history, search }: StationDetailProps) {
  const t = await getTranslations('StationDetail');
  const tInfo = await getTranslations('StationInfo');

  return (
    <div className="mx-auto max-w-4xl overflow-hidden rounded-xl bg-white shadow-2xl">
      {/* Header */}
      <div className="relative flex items-center justify-between bg-[#0078BE] p-4 text-white">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-bold">{station.brand || station.name}</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${station.isOpen ? "bg-green-600" : "bg-red-600"}`}>
            {station.isOpen ? tInfo('open') : tInfo('closed')}
          </span>
        </div>
        <Link
          href={searchHref(search)}
          scroll={false}
          aria-label={tInfo('close')}
          className="rounded-full p-1 hover:bg-white/20"
        >
          <X className="h-6 w-6" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-2">
        {/* Info Column */}
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-bold text-[#003050]">{t('address')}</h3>
            <p className="text-lg text-gray-700">
              {station.street} {station.houseNumber}
            </p>
            <p className="text-lg font-bold text-[#003050]">
              {station.postCode} {station.place}
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-xl font-bold text-[#003050]">{t('openingHours')}</h3>
            <div className="space-y-1 text-gray-700">
              {station.wholeDay ? (
                <p>{tInfo('wholeDay')}</p>
              ) : station.openingTimes.length > 0 ? (
                station.openingTimes.map((time, index) => (
                  <div key={index} className="flex justify-between gap-4">
                    <span>{time.text}</span>
                    <span>{time.start.slice(0, 5)}-{time.end.slice(0, 5)}</span>
                  </div>
                ))
              ) : (
                <p>{tInfo('noOpeningTimes')}</p>
              )}
            </div>
            {station.overrides.length > 0 && (
              <div className="mt-3 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                <p className="font-bold">{tInfo('overrides')}</p>
                <ul>
                  {station.overrides.map((override) => (
                    <li key={override}>{override}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <FavoriteButtonFull stationId={station.id} />

          <NavigationDropdown lat={station.lat} lng={station.lng} />

          <ComplaintForm stationId={station.id} />
        </div>

        {/* Map Column */}
        <div className="h-64 overflow-hidden rounded-lg md:h-full">
          <StationMap station={{ ...station, price: station[search.type] }} />
        </div>
      </div>

      <PriceHistory history={history} initialFuel={search.type} />

      {/* Prices Section */}
      <div className="bg-[#003050] p-6 text-white">
        <h3 className="mb-6 text-xl font-bold">{t('currentPrices')}</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(Object.keys(FUELS) as Fuel[]).map((fuel) => (
            <div key={fuel} className="flex items-center justify-between rounded-lg bg-white/10 p-4 backdrop-blur-sm">
              <div>
                <div className="text-lg font-bold">{FUELS[fuel]}</div>
                <div className="text-xs text-gray-300">{t('priceSource')}</div>
              </div>
              {station[fuel] === null ? (
                <div className="text-sm text-gray-300">{tInfo('noPrice')}</div>
              ) : (
                <div className="text-2xl font-mono font-bold">{station[fuel].toFixed(3)} €</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
