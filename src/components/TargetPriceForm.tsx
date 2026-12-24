"use client";

import { useState } from "react";
import { Bell, BellRing } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { setTargetPrice } from "@/actions/favorites";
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
  const t = useTranslations('TargetPrice');
  const [editing, setEditing] = useState(false);
  const [fuel, setFuel] = useState<Fuel>(target?.fuel ?? "diesel");
  const [price, setPrice] = useState(target?.price.toFixed(3) ?? "");
  const [saving, setSaving] = useState(false);

  const save = async (next: Target | null) => {
    setSaving(true);
    const ok = await setTargetPrice(stationId, next).catch(() => false);
    setSaving(false);
    if (!ok) {
      toast.error(t('failed'));
      return;
    }
    onChange(next);
    setEditing(false);
  };

  if (!editing) {
    const Icon = reached ? BellRing : Bell;
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`flex items-center gap-1.5 text-xs ${
          reached ? "font-bold text-green-700" : "text-gray-500 hover:text-[#0078BE]"
        }`}
      >
        <Icon className="h-3.5 w-3.5" />
        {target
          ? `${reached ? t('reached') : t('label')}: ${FUELS[target.fuel]} ≤ ${target.price.toFixed(3)} €`
          : t('set')}
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const value = parsePrice(price);
        if (value === null) toast.error(t('invalid'));
        else save({ fuel, price: value });
      }}
      className="space-y-2 text-xs text-gray-700"
    >
      <div className="flex gap-2">
        <select
          aria-label={t('fuel')}
          value={fuel}
          onChange={(e) => setFuel(e.target.value as Fuel)}
          className="min-w-0 flex-1 rounded border border-gray-300 bg-white p-1.5"
        >
          {(Object.keys(FUELS) as Fuel[]).map((key) => (
            <option key={key} value={key}>{FUELS[key]}</option>
          ))}
        </select>
        <input
          aria-label={t('label')}
          inputMode="decimal"
          placeholder="1.599"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="w-20 rounded border border-gray-300 p-1.5"
        />
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="font-bold text-[#0078BE] disabled:opacity-50">{t('save')}</button>
        {target && (
          <button type="button" disabled={saving} onClick={() => save(null)} className="text-red-600 disabled:opacity-50">{t('remove')}</button>
        )}
        <button type="button" onClick={() => setEditing(false)} className="text-gray-500">{t('cancel')}</button>
      </div>
    </form>
  );
}
