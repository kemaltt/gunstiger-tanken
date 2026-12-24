"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Price } from "@/components/Price";
import { Link } from "@/i18n/routing";
import { locate, mayLocate, type Position } from "@/lib/geolocation";
import { FUELS, parseSearch, searchHref, type Fuel } from "@/lib/search";
import type { TankerKoenigStation } from "@/lib/tankerkoenig";

const FUEL_KEYS = Object.keys(FUELS) as Fuel[];

export interface Nearby {
  position: Position;
  /** The cheapest open station for each fuel. */
  prices: Record<Fuel, number | null>;
}

/** The cheapest prices nearby, but only for visitors who already allowed their position. */
export function useNearbyPrices(): Nearby | null {
  const [nearby, setNearby] = useState<Nearby | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!(await mayLocate()) || !active) return;
      const position = await locate();
      if (!active) return;
      const { r } = parseSearch({});
      const response = await fetch(`/api/stations?lat=${position.lat}&lng=${position.lng}&rad=${r}`);
      const data: { ok: boolean; stations: TankerKoenigStation[] } = await response.json();
      if (!active || !data.ok) return;

      const cheapest = (fuel: Fuel) => {
        const prices = data.stations.flatMap((s) => (s.isOpen && s[fuel] !== null ? [s[fuel]] : []));
        return prices.length > 0 ? Math.min(...prices) : null;
      };
      const prices = { diesel: cheapest("diesel"), e5: cheapest("e5"), e10: cheapest("e10") };
      if (FUEL_KEYS.some((fuel) => prices[fuel] !== null)) setNearby({ position, prices });
    })().catch(() => {
      // Only an extra: the search works without it.
    });
    return () => {
      active = false;
    };
  }, []);

  return nearby;
}

export function NearbyPrices({ nearby, tileClassName }: { nearby: Nearby; tileClassName: string }) {
  const t = useTranslations("HomePage");
  return (
    <section className="mt-5">
      <h2 className="mb-2 font-bold">{t("nearby")}</h2>
      <div className="flex gap-2">
        {FUEL_KEYS.map((fuel) => (
          <Link
            key={fuel}
            href={searchHref({ ...parseSearch({}), ...nearby.position, type: fuel })}
            className={`min-w-0 flex-1 px-1 py-2.5 text-center ${tileClassName}`}
          >
            <span className="block text-sm font-semibold">{FUELS[fuel]}</span>
            <span className="block text-[25px] font-extrabold leading-tight">
              <Price value={nearby.prices[fuel]} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
