"use client";

import { X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LitersSlider } from "@/components/LitersSlider";
import { useSettings } from "@/contexts/SettingsContext";
import { routing, usePathname, useRouter } from "@/i18n/routing";
import { THEMES, type Theme } from "@/lib/settings";

function ThemePreview({ theme }: { theme: Theme }) {
  return (
    <span
      aria-hidden="true"
      data-theme={theme}
      className="relative h-[60px] w-[92px] shrink-0 overflow-hidden rounded-lg bg-land"
    >
      <span className="absolute inset-x-0 top-0 h-3.5 bg-head" />
      <span className="absolute bottom-0 left-0 top-3.5 w-8 bg-panel" />
      <span className="absolute left-8 right-0 top-[38px] h-1.5 bg-main" />
      <span className="absolute left-[50px] top-[22px] h-3.5 w-[26px] rounded bg-best" />
    </span>
  );
}

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const t = useTranslations("Settings");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme, liters } = useSettings();

  return (
    <section
      aria-label={t("title")}
      className="absolute right-0 top-full z-40 mt-2 w-[min(420px,calc(100vw-32px))] rounded-ui-card border bg-panel p-6 text-left font-normal text-ink shadow-2xl"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-extrabold">{t("title")}</h2>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label={t("close")}
          className="-mr-2.5 flex h-11 w-11 items-center justify-center"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      <fieldset className="mt-3">
        <legend className="mb-2.5 font-bold">{t("design")}</legend>
        <div className="space-y-2.5">
          {THEMES.map((key) => (
            <label
              key={key}
              className={`flex cursor-pointer items-center gap-3.5 rounded-ui border-3 bg-soft py-2.5 pl-2.5 pr-3.5 ${
                key === theme ? "border-accent" : "border-transparent"
              }`}
            >
              <ThemePreview theme={key} />
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">{t(`themes.${key}`)}</span>
                <span className="block text-sm text-sub">{t(`themeInfo.${key}`)}</span>
              </span>
              <input
                type="radio"
                name="theme"
                checked={key === theme}
                onChange={() => setTheme(key)}
                className="h-5 w-5 shrink-0 accent-accent"
              />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 flex justify-between font-bold">
        <span>{t("liters")}</span>
        <span>{t("litersValue", { count: liters })}</span>
      </div>
      <LitersSlider />

      <div className="mb-2 mt-2 font-bold">{t("language")}</div>
      <div className="segments">
        {["de", "en", "tr"].map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === locale}
            onClick={() =>
              router.replace(`${pathname}${window.location.search}`, {
                locale: key as (typeof routing.locales)[number],
              })
            }
            className={`segment ${key === locale ? "segment-on" : ""}`}
          >
            {key.toUpperCase()}
          </button>
        ))}
      </div>
    </section>
  );
}
