"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { getFavoritePrices, getFavorites } from "@/actions/favorites";
import { Drawer } from "@/components/Drawer";
import { Price } from "@/components/Price";
import { TargetPriceForm, type Target } from "@/components/TargetPriceForm";
import { useFavorites } from "@/contexts/FavoritesContext";
import { useSidebar } from "@/contexts/SidebarContext";
import { Link } from "@/i18n/routing";
import { FUELS, type Fuel } from "@/lib/search";
import type { StationPrices } from "@/lib/tankerkoenig";

type Favorite = Awaited<ReturnType<typeof getFavorites>>[number];

const getTarget = (favorite: Favorite): Target | null =>
  favorite.targetFuel && favorite.targetPrice
    ? { fuel: favorite.targetFuel as Fuel, price: favorite.targetPrice }
    : null;

export function FavoritesPanel() {
  const { isFavoritesOpen, closeFavorites } = useFavorites();
  const { data: session } = useSession();
  const { openSidebar } = useSidebar();
  const t = useTranslations("FavoritesPanel");

  return (
    <Drawer title={t("title")} side="left" open={isFavoritesOpen} onClose={closeFavorites}>
      {session ? (
        // Mounted on opening, so that the prices are current each time.
        isFavoritesOpen && <FavoritesList onClose={closeFavorites} />
      ) : (
        <div className="py-10 text-center">
          <Star className="mx-auto mb-4 h-10 w-10 text-sub" />
          <h3 className="mb-2 text-xl font-extrabold">{t("loginRequired")}</h3>
          <p className="mb-6 text-sub">{t("loginDescription")}</p>
          <button
            type="button"
            onClick={() => {
              closeFavorites();
              openSidebar();
            }}
            className="btn-primary mx-auto"
          >
            {t("loginButton")}
          </button>
        </div>
      )}
    </Drawer>
  );
}

function FavoritesList({ onClose }: { onClose: () => void }) {
  const t = useTranslations("FavoritesPanel");
  const tInfo = useTranslations("StationInfo");
  const tErrors = useTranslations("Errors");
  const { toggle } = useFavorites();
  const [favorites, setFavorites] = useState<Favorite[] | null>(null);
  const [prices, setPrices] = useState<Record<string, StationPrices>>({});
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const data = await getFavorites().catch(() => []);
      if (!active) return;
      setFavorites(data);
      if (data.length === 0) return;
      const current = await getFavoritePrices().catch(() => ({}));
      if (active) setPrices(current);
    })();
    return () => {
      active = false;
    };
  }, []);

  const getStatus = (favorite: Favorite): StationPrices["status"] =>
    prices[favorite.stationId]?.status ?? (favorite.station.isOpen ? "open" : "closed");

  const isTargetReached = (favorite: Favorite): boolean => {
    const target = getTarget(favorite);
    const price = target && getStatus(favorite) === "open" && prices[favorite.stationId]?.[target.fuel];
    return Boolean(target && price && price <= target.price);
  };

  const remove = async (favorite: Favorite) => {
    if ((await toggle(favorite.stationId)) === null) {
      toast.error(tErrors("favoriteFailed"));
      return;
    }
    setFavorites((current) => current && current.filter((f) => f.id !== favorite.id));
    toast.success(t("removed"));
  };

  if (!favorites) {
    return (
      <div className="space-y-3" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-ui bg-soft" />
        ))}
      </div>
    );
  }

  const term = searchTerm.trim().toLowerCase();
  const visible = favorites.filter(({ station }) =>
    [station.name, station.brand, station.street, station.place].some((text) => text?.toLowerCase().includes(term))
  );

  return (
    <>
      <input
        type="search"
        aria-label={t("searchPlaceholder")}
        placeholder={t("searchPlaceholder")}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="field"
      />

      {visible.length === 0 && (
        <div className="py-10 text-center text-sub">
          <p className="font-semibold">{t("noFavorites")}</p>
          <p className="mt-1">{term ? t("tryDifferent") : t("addFavorites")}</p>
        </div>
      )}

      <ul>
        {visible.map((favorite) => {
          const { station, stationId } = favorite;
          const status = getStatus(favorite);
          return (
            <li key={favorite.id} className="border-b pb-3 pt-4">
              <div className="flex items-start gap-2">
                <Link
                  href={`/?q=${encodeURIComponent(`${station.postCode} ${station.place}`)}&type=diesel&r=5&id=${station.id}`}
                  onClick={onClose}
                  className="min-w-0 flex-1"
                >
                  <span className="block truncate text-xl font-extrabold">{station.brand || station.name}</span>
                  <span className="block text-[15px] text-sub">
                    {station.street} {station.houseNumber}, {station.postCode} {station.place}
                    <br />
                    {status === "no prices" ? tInfo("noPrice") : status === "open" ? t("open") : t("closed")}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => remove(favorite)}
                  aria-label={t("remove")}
                  title={t("remove")}
                  className="-mr-3 -mt-2 flex h-12 w-12 shrink-0 items-center justify-center"
                >
                  <Star className="h-6 w-6 fill-current" />
                </button>
              </div>
              {status === "open" && prices[stationId] && (
                <dl className="mb-1 mt-2.5 flex gap-6">
                  {(Object.keys(FUELS) as Fuel[]).map((fuel) => (
                    <div key={fuel}>
                      <dt className="text-sm text-sub">{FUELS[fuel]}</dt>
                      <dd className="text-[22px] font-extrabold leading-tight">
                        <Price value={prices[stationId][fuel] || null} />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              <TargetPriceForm
                stationId={stationId}
                target={getTarget(favorite)}
                reached={isTargetReached(favorite)}
                onChange={(target) =>
                  setFavorites((current) =>
                    current &&
                    current.map((f) =>
                      f.id === favorite.id
                        ? { ...f, targetFuel: target?.fuel ?? null, targetPrice: target?.price ?? null }
                        : f
                    )
                  )
                }
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
