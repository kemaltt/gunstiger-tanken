"use client";

import { Loader2, LocateFixed } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "@/i18n/routing";
import { locate } from "@/lib/geolocation";
import { parseSearch, RADII, searchHref, type Search } from "@/lib/search";
import type { Theme } from "@/lib/settings";

type Variant = "header" | Theme;

const STYLES: Record<Variant, Record<"form" | "input" | "select" | "locate" | "submit", string>> = {
  header: {
    form: "flex min-w-0 overflow-hidden rounded-ui border-2 border-form-line bg-white text-[#1b1a1f]",
    input: "h-12 min-w-0 flex-1 px-4",
    select: "h-12 w-[84px] border-l border-[#cfccd6] pl-2",
    locate: "h-12 w-11",
    submit: "h-12 bg-search px-4 text-search-ink sm:px-5",
  },
  karte: {
    form: "flex flex-wrap gap-2 text-[#1b1a1f]",
    input: "h-14 min-w-0 flex-[4_1_200px] rounded-[14px] border-2 border-[#1b1a1f] px-4",
    select: "h-14 flex-[1_1_90px] rounded-[14px] border-2 border-[#1b1a1f] px-2.5",
    locate: "h-14 w-14 rounded-[14px] bg-[#eeecf1]",
    submit: "h-14 flex-[1_0_120px] rounded-[14px] bg-[#d3321f] px-5 text-white",
  },
  autobahn: {
    form: "flex flex-wrap gap-2.5 text-[#10233c]",
    input: "h-[60px] min-w-0 flex-[1_1_260px] rounded-lg bg-white px-5 text-xl",
    select: "h-[60px] flex-[1_1_100px] rounded-lg bg-white px-3 sm:flex-[0_1_120px]",
    locate: "h-[60px] w-[60px] rounded-lg bg-[#e3edf9]",
    submit: "h-[60px] flex-[1_0_140px] rounded-lg bg-[#ffb800] px-6 text-xl sm:flex-[0_1_150px]",
  },
  nacht: {
    form: "flex flex-wrap gap-2 rounded-[22px] bg-white p-2 text-[#0a2a30]",
    input: "h-[52px] min-w-0 flex-[1_1_100%] rounded-[14px] px-3.5 text-[17px] sm:flex-[4_1_160px]",
    select: "h-[52px] flex-[1_1_96px] sm:flex-[0_1_96px] rounded-[14px] bg-[#e3efec] px-2",
    locate: "h-[52px] w-[52px] rounded-[14px] bg-[#e3efec]",
    submit: "h-[52px] flex-[1_0_110px] rounded-[14px] bg-[#ff6a55] px-5",
  },
};

export function SearchForm({ variant }: { variant: Variant }) {
  const searchParams = useSearchParams();
  const search = parseSearch(Object.fromEntries(searchParams));
  // Start over when another place is shown, for example after opening a favorite.
  return <Form key={`${search.q}|${search.lat}|${search.r}`} search={search} variant={variant} />;
}

function Form({ search, variant }: { search: Search; variant: Variant }) {
  const router = useRouter();
  const t = useTranslations("HomePage");
  const tResults = useTranslations("Results");
  const [query, setQuery] = useState(search.q ?? "");
  const [radius, setRadius] = useState(search.r);
  const [locating, setLocating] = useState(false);
  const styles = STYLES[variant];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(searchHref({ ...search, q: query.trim(), r: radius }));
    } else if (search.lat !== undefined) {
      router.push(searchHref({ ...search, q: undefined, r: radius }));
    }
  };

  const handleLocate = async () => {
    setLocating(true);
    try {
      const position = await locate();
      setQuery("");
      router.push(searchHref({ ...search, ...position, q: undefined, r: radius }));
    } catch {
      toast.error(t("locationFailed"));
    } finally {
      setLocating(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} role="search" className={`font-semibold [color-scheme:light] ${styles.form}`}>
      <input
        type="search"
        aria-label={t("searchPlaceholder")}
        placeholder={t("searchPlaceholder")}
        value={query}
        maxLength={200}
        onChange={(e) => setQuery(e.target.value)}
        className={`placeholder:font-normal placeholder:text-[#57535f] ${styles.input}`}
      />
      <select
        aria-label={tResults("radius")}
        value={radius}
        onChange={(e) => setRadius(Number(e.target.value))}
        className={styles.select}
      >
        {RADII.map((km) => (
          <option key={km} value={km}>{km} km</option>
        ))}
      </select>
      <button
        type="button"
        onClick={handleLocate}
        disabled={locating}
        aria-label={t("useLocation")}
        title={t("useLocation")}
        className={`flex shrink-0 items-center justify-center ${styles.locate}`}
      >
        {locating ? <Loader2 className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5" />}
      </button>
      <button type="submit" className={`font-bold ${styles.submit}`}>{t("searchButton")}</button>
    </form>
  );
}
