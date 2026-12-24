"use client";

import { Search, LocateFixed, Star, ChevronDown, X } from "lucide-react";
import { useState } from "react";
import { useRouter } from "@/i18n/routing";
import { useSearchParams } from "next/navigation";
import { useFavorites } from "@/contexts/FavoritesContext";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { parseSearch, searchHref, type Fuel } from "@/lib/search";

export function SearchForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openFavorites } = useFavorites();
  const t = useTranslations('HomePage');
  
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const search = parseSearch(Object.fromEntries(searchParams));
  const [fuelType, setFuelType] = useState<Fuel>(search.type);
  const [radius, setRadius] = useState(search.r);
  const [locating, setLocating] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(searchHref({ ...search, q: query.trim(), type: fuelType, r: radius }));
    } else if (search.lat !== undefined) {
      router.push(searchHref({ ...search, q: undefined, type: fuelType, r: radius }));
    }
  };

  const handleLocate = () => {
    if (!navigator.geolocation) {
      toast.error(t('locationFailed'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        setQuery("");
        // Rounded to about 100 m: enough for the search, and better for privacy and caching.
        const round = (value: number) => Math.round(value * 1000) / 1000;
        router.push(searchHref({
          ...search,
          q: undefined,
          lat: round(coords.latitude),
          lng: round(coords.longitude),
          type: fuelType,
          r: radius,
        }));
      },
      () => {
        setLocating(false);
        toast.error(t('locationFailed'));
      },
      { timeout: 10_000, maximumAge: 60_000 }
    );
  };

  return (
    <div className="w-full max-w-4xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Main Search Bar */}
        <div className="relative flex h-14 w-full items-center overflow-hidden rounded-lg bg-white shadow-lg">
          <button
            type="button"
            onClick={handleLocate}
            disabled={locating}
            title={t('useLocation')}
            aria-label={t('useLocation')}
            className="flex h-full w-14 items-center justify-center text-[#0078BE] hover:text-[#006098]"
          >
            <LocateFixed className={`h-6 w-6 ${locating ? "animate-pulse" : ""}`} />
          </button>
          <input
            type="text"
            placeholder={t('searchPlaceholder')}
            className="h-full min-w-0 flex-1 text-lg text-gray-900 placeholder:text-gray-400 focus:outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                router.push("/");
              }}
              className="flex h-full w-10 items-center justify-center text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          <button
            type="submit"
            className="flex h-full w-16 items-center justify-center bg-[#0078BE] text-white transition-colors hover:bg-[#006098]"
          >
            <Search className="h-6 w-6" />
          </button>
        </div>

        {/* Options Row */}
        <div className="flex flex-wrap gap-4">
          {/* Fuel Type Dropdown */}
          <div className="relative min-w-[140px] flex-1 sm:flex-none">
            <select
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value as Fuel)}
              className="h-12 w-full appearance-none rounded-lg bg-[#0078BE] px-4 pr-10 text-white focus:outline-none focus:ring-2 focus:ring-white/20"
            >
              <option value="diesel">Diesel</option>
              <option value="e10">Super E10</option>
              <option value="e5">Super E5</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white" />
          </div>

          {/* Radius Dropdown */}
          <div className="relative min-w-[100px] flex-1 sm:flex-none">
            <select
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="h-12 w-full appearance-none rounded-lg bg-[#0078BE] px-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20"
            >
              <option value="1">1 km</option>
              <option value="2">2 km</option>
              <option value="5">5 km</option>
              <option value="10">10 km</option>
              <option value="15">15 km</option>
              <option value="20">20 km</option>
              <option value="25">25 km</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white" />
          </div>

          {/* Spacer to push Favorites to right on large screens */}
          <div className="hidden flex-1 sm:block" />

          {/* Favorites Button */}
          <button
            type="button"
            onClick={openFavorites}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0078BE] px-6 font-medium text-white transition-colors hover:bg-[#006098] sm:flex-none"
          >
            <Star className="h-5 w-5" />
            <span>{t('favorites')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
