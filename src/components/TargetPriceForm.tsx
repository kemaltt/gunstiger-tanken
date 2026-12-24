"use client";

import { useState } from "react";
import { Bell, BellRing } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { setTargetPrice } from "@/actions/favorites";
import { formatPrice } from "@/lib/format";
import { FUELS, type Fuel } from "@/lib/search";
import { parsePrice } from "@/lib/validation";

export interface Target {
  fuel: Fuel;
  price: number;
}

interface TargetPriceFormProps {
  stationId: string;
  target: Target | null;
  reached: boolean;
  onChange: (target: Target | null) => void;
}

export function TargetPriceForm({ stationId, target, reached, onChange }: TargetPriceFormProps) {
  const t = useTranslations("TargetPrice");
  const locale = useLocale();
  const [editing, setEditing] = useState(false);
  const [fuel, setFuel] = useState<Fuel>(target?.fuel ?? "diesel");
  const [price, setPrice] = useState(target ? formatPrice(target.price, locale) : "");
  const [saving, setSaving] = useState(false);

  const save = async (next: Target | null) => {
    setSaving(true);
    const ok = await setTargetPrice(stationId, next).catch(() => false);
    setSaving(false);
    if (!ok) {
      toast.error(t("failed"));
      return;
    }
    if (!next) setPrice("");
    onChange(next);
    setEditing(false);
  };

  if (!editing) {
    const Icon = reached ? BellRing : Bell;
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`flex min-h-11 items-center gap-2 text-left text-[15px] font-bold ${reached ? "text-good" : "text-sub"}`}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        {target
          ? `${reached ? t("reached") : t("label")}: ${FUELS[target.fuel]} ≤ ${formatPrice(target.price, locale)} €`
          : t("set")}
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const value = parsePrice(price);
        if (value === null) toast.error(t("invalid"));
        else save({ fuel, price: value });
      }}
      className="mt-1.5 space-y-2"
    >
      <div role="group" aria-label={t("fuel")} className="segments">
        {(Object.keys(FUELS) as Fuel[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={fuel === key}
            onClick={() => setFuel(key)}
            className={`segment ${fuel === key ? "segment-on" : ""}`}
          >
            {FUELS[key]}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          aria-label={t("label")}
          inputMode="decimal"
          autoFocus
          placeholder={formatPrice(1.599, locale)}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="field flex-1"
        />
        <button type="submit" disabled={saving} className="btn-primary">{t("save")}</button>
      </div>
      <div className="flex gap-4">
        {target && (
          <button type="button" disabled={saving} onClick={() => save(null)} className="btn-text">{t("remove")}</button>
        )}
        <button type="button" onClick={() => setEditing(false)} className="btn-text">{t("cancel")}</button>
      </div>
    </form>
  );
}
