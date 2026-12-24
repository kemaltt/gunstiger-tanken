"use client";

import { useLocale } from "next-intl";
import { formatPrice } from "@/lib/format";

/** German pumps show the third decimal raised. */
export function Price({ value }: { value: number | null }) {
  const locale = useLocale();
  if (value === null) return <span aria-hidden="true">–</span>;
  // Formatted first, to avoid floating point errors.
  const text = formatPrice(value, locale);
  return (
    <span className="whitespace-nowrap tracking-tight" aria-label={`${text} €`} role="text">
      {text.slice(0, -1)}
      <sup className="top-[-0.45em] text-[0.58em] leading-none">{text.slice(-1)}</sup>
    </span>
  );
}
