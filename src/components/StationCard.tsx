"use client";

import { useLocale, useTranslations } from "next-intl";
import { NavigationDropdown } from "@/components/NavigationDropdown";
import { Price } from "@/components/Price";
import { useSettings } from "@/contexts/SettingsContext";
import { Link } from "@/i18n/routing";
import { formatAmount, formatTenth } from "@/lib/format";
import { FUELS, searchHref, type Fuel, type Search } from "@/lib/search";
import type { TankerKoenigStation } from "@/lib/tankerkoenig";

/** The station selected on the map. */
export function StationCard({ station, search }: { station: TankerKoenigStation; search: Search }) {
  const t = useTranslations("Results");
  const tInfo = useTranslations("StationInfo");
  const locale = useLocale();
  const { liters } = useSettings();

  return (
    <div className="absolute inset-x-3 bottom-6 z-[1000] mx-auto max-w-[900px] rounded-ui-card bg-card-bg p-5 text-card-ink shadow-[0_10px_34px_rgb(0_0_0/0.26)] outline-2 -outline-offset-8 outline-card-line sm:inset-x-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3.5">
        <div className="min-w-0 flex-[1_1_160px]">
          <h2 className="truncate text-2xl font-extrabold leading-tight">{station.brand || station.name}</h2>
          <p className="mt-1">
            {station.street} {station.houseNumber}, {station.place}
            <br />
            {station.isOpen ? tInfo("open") : tInfo("closed")} · {formatTenth(station.dist, locale)} km
          </p>
        </div>
        <dl className="flex gap-4">
          {(Object.keys(FUELS) as Fuel[]).map((fuel) => (
            <div key={fuel}>
              <dt className="text-sm">{FUELS[fuel]}</dt>
              <dd className="text-[21px] font-bold"><Price value={station[fuel]} /></dd>
            </div>
          ))}
        </dl>
        {station.price !== null && (
          <div>
            <div className="text-sm">{liters} l {FUELS[search.type]}</div>
            <div className="whitespace-nowrap text-[26px] font-extrabold leading-tight tracking-tight">
              {formatAmount(station.price * liters, locale)} €
            </div>
          </div>
        )}
        <div className="flex flex-1 gap-2 sm:flex-none">
          <Link
            href={searchHref(search, station.id)}
            className="flex min-h-12 flex-1 items-center justify-center rounded-ui border-2 border-current px-4 font-bold"
          >
            {t("details")}
          </Link>
          <NavigationDropdown lat={station.lat} lng={station.lng} />
        </div>
      </div>
    </div>
  );
}
