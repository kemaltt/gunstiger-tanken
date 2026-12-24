"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSettings } from "@/contexts/SettingsContext";
import { formatAmount } from "@/lib/format";

export function TankCost({ price }: { price: number }) {
  const t = useTranslations("Results");
  const locale = useLocale();
  const { liters } = useSettings();
  return (
    <span>
      {t("costs", { liters })}{" "}
      <strong className="whitespace-nowrap text-[19px]">{formatAmount(price * liters, locale)} €</strong>
    </span>
  );
}
