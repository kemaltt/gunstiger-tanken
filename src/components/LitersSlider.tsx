"use client";

import { useTranslations } from "next-intl";
import { useSettings } from "@/contexts/SettingsContext";
import { MAX_LITERS, MIN_LITERS } from "@/lib/settings";

export function LitersSlider() {
  const t = useTranslations("Settings");
  const { liters, setLiters } = useSettings();
  return (
    <input
      type="range"
      aria-label={t("litersLabel")}
      min={MIN_LITERS}
      max={MAX_LITERS}
      step={5}
      value={liters}
      onChange={(e) => setLiters(Number(e.target.value))}
      className="block h-11 w-full cursor-pointer accent-accent"
    />
  );
}
