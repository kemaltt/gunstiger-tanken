import { getLocale, getTranslations } from "next-intl/server";
import { ComplaintForm } from "@/components/ComplaintForm";
import { FavoriteButton } from "@/components/FavoriteButton";
import { NavigationDropdown } from "@/components/NavigationDropdown";
import { Price } from "@/components/Price";
import { PriceHistory } from "@/components/PriceHistory";
import { TankCost } from "@/components/TankCost";
import { Link } from "@/i18n/routing";
import { formatTenth } from "@/lib/format";
import type { PricePeriod } from "@/lib/price-history";
import { FUELS, searchHref, type Fuel, type Search } from "@/lib/search";
import type { StationDetails } from "@/lib/tankerkoenig";

interface StationDetailProps {
  station: StationDetails;
  /** Distance in km, if the station belongs to the results. */
  dist: number | undefined;
  history: PricePeriod[];
  search: Search;
}

export async function StationDetail({ station, dist, history, search }: StationDetailProps) {
  const t = await getTranslations("StationDetail");
  const tInfo = await getTranslations("StationInfo");
  const tResults = await getTranslations("Results");
  const locale = await getLocale();
  const price = station[search.type];
  const heading = "mb-1.5 mt-6 text-[19px] font-extrabold";

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight">{station.brand || station.name}</h1>
          <p className="mb-3.5 mt-1.5 text-sub">
            {station.street} {station.houseNumber}, {station.postCode} {station.place}
            <br />
            <strong className="text-ink">{station.isOpen ? tInfo("open") : tInfo("closed")}</strong>
            {dist !== undefined && `, ${tResults("distance", { km: formatTenth(dist, locale) })}`}
          </p>
        </div>
        <FavoriteButton stationId={station.id} className="rounded-ui bg-soft" />
      </div>

      <div className="flex gap-2">
        {(Object.keys(FUELS) as Fuel[]).map((fuel) => (
          <Link
            key={fuel}
            href={searchHref({ ...search, type: fuel }, station.id)}
            scroll={false}
            aria-current={fuel === search.type ? "true" : undefined}
            className={`min-w-0 flex-1 rounded-ui px-1 py-2.5 text-center ${
              fuel === search.type ? "bg-sel text-sel-ink" : "bg-soft"
            }`}
          >
            <span className="block text-sm font-semibold">{FUELS[fuel]}</span>
            <span className="block text-[25px] font-extrabold leading-tight">
              <Price value={station[fuel]} />
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {price === null ? <span className="text-sub">{tInfo("noPrice")}</span> : <TankCost price={price} />}
        <NavigationDropdown lat={station.lat} lng={station.lng} />
      </div>

      <PriceHistory key={search.type} history={history} fuel={search.type} />

      <h2 className={heading}>{t("openingHours")}</h2>
      {station.wholeDay ? (
        <p>{tInfo("wholeDay")}</p>
      ) : station.openingTimes.length > 0 ? (
        <dl>
          {station.openingTimes.map((time, index) => (
            <div key={index} className="flex justify-between gap-4 border-b py-1.5">
              <dt>{time.text}</dt>
              <dd className="whitespace-nowrap font-semibold">{time.start.slice(0, 5)}–{time.end.slice(0, 5)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>{tInfo("noOpeningTimes")}</p>
      )}
      {station.overrides.length > 0 && (
        <div className="mt-2.5 rounded-ui bg-soft px-3.5 py-2.5">
          <p className="font-bold">{tInfo("overrides")}</p>
          <ul>
            {station.overrides.map((override) => (
              <li key={override}>{override}</li>
            ))}
          </ul>
        </div>
      )}

      <ComplaintForm stationId={station.id} />
    </>
  );
}
