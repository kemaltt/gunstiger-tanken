"use client";

import { useState } from "react";
import { Flag, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { COMPLAINT_TYPES, parseCorrection, type ComplaintType } from "@/lib/complaint";

const PLACEHOLDERS = {
  none: "",
  price: "1.659",
  text: "",
  postcode: "10115",
  location: "52.52001, 13.40495",
};

export function ComplaintForm({ stationId }: { stationId: string }) {
  const t = useTranslations('Complaint');
  const tErrors = useTranslations('Errors');
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ComplaintType>("wrongPriceDiesel");
  const [correction, setCorrection] = useState("");
  const [sending, setSending] = useState(false);
  const kind = COMPLAINT_TYPES[type];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parseCorrection(type, correction) === null) {
      toast.error(t('invalidCorrection'));
      return;
    }

    setSending(true);
    try {
      const response = await fetch("/api/complaint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: stationId,
          type,
          correction: kind === "none" ? undefined : correction,
        }),
      });
      if (response.ok) {
        toast.success(t('success'));
        setCorrection("");
        setOpen(false);
      } else {
        toast.error(response.status === 429 ? tErrors('tooManyRequests') : t('failed'));
      }
    } catch {
      toast.error(t('failed'));
    } finally {
      setSending(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-text mt-3"
      >
        <Flag className="h-4 w-4" />
        {t('title')}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-3 rounded-ui bg-soft p-4">
      <h2 className="text-[19px] font-extrabold">{t('title')}</h2>
      <label className="block">
        <span className="mb-1 block">{t('typeLabel')}</span>
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value as ComplaintType);
            setCorrection("");
          }}
          className="field"
        >
          {(Object.keys(COMPLAINT_TYPES) as ComplaintType[]).map((value) => (
            <option key={value} value={value}>{t(`types.${value}`)}</option>
          ))}
        </select>
      </label>
      {kind !== "none" && (
        <label className="block">
          <span className="mb-1 block">{t('correctionLabel')}</span>
          <input
            required
            maxLength={200}
            inputMode={kind === "price" ? "decimal" : kind === "postcode" ? "numeric" : "text"}
            placeholder={PLACEHOLDERS[kind]}
            value={correction}
            onChange={(e) => setCorrection(e.target.value)}
            className="field"
          />
        </label>
      )}
      <p className="text-sm text-sub">{t('hint')}</p>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={sending}
          className="btn-primary"
        >
          {sending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t('submit')}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-text px-2">
          {t('cancel')}
        </button>
      </div>
    </form>
  );
}
