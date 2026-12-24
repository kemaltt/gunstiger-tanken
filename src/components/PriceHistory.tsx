"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { PricePeriod } from "@/lib/price-history";
import { formatPrice } from "@/lib/format";
import { FUELS, type Fuel } from "@/lib/search";

// About the width of the panel, so that the text keeps its size.
const WIDTH = 372;
const HEIGHT = 170;
const PAD = { top: 10, right: 8, bottom: 30, left: 46 };

export function PriceHistory({ history, fuel }: { history: PricePeriod[]; fuel: Fuel }) {
  const t = useTranslations('PriceHistory');
  const locale = useLocale();
  const [active, setActive] = useState<number | null>(null);

  // Germany's time zone regardless of the viewer, and identical on server and client.
  const format = (time: number, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: "Europe/Berlin", ...options }).format(time);
  const dateTime = (time: number) =>
    format(time, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

  // Rows also change when another fuel does, so merge equal neighbours.
  const periods: { from: number; to: number; price: number }[] = [];
  for (const row of history) {
    const price = row[fuel];
    if (price === null) continue;
    const last = periods.at(-1);
    if (last?.price === price) last.to = row.to;
    else periods.push({ from: row.from, to: row.to, price });
  }

  const prices = periods.map((p) => p.price);
  const low = Math.min(...prices);
  const high = Math.max(...prices);

  // At least 4 cents tall, so that tiny changes do not look dramatic.
  const middle = (low + high) / 2;
  const half = Math.max((high - low) * 0.6, 0.02);
  const start = periods[0]?.from ?? 0;
  const end = Math.max(periods.at(-1)?.to ?? 0, start + 60 * 60 * 1000);
  const x = (time: number) =>
    PAD.left + ((time - start) / (end - start)) * (WIDTH - PAD.left - PAD.right);
  const y = (price: number) =>
    PAD.top + ((middle + half - price) / (2 * half)) * (HEIGHT - PAD.top - PAD.bottom);
  const ticks = [middle + half * 0.8, middle, middle - half * 0.8];

  const handleMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const position = ((e.clientX - box.left) / box.width) * WIDTH;
    const next = periods.findIndex((p) => x(p.from) > position);
    setActive(next === -1 ? periods.length - 1 : Math.max(next - 1, 0));
  };

  const selected = active === null ? undefined : periods[active];

  const euros = (price: number) => <strong className="whitespace-nowrap text-ink">{formatPrice(price, locale)} €</strong>;

  return (
    <section>
      <h2 className="mb-1.5 mt-6 text-[19px] font-extrabold">{t("title")}</h2>

      {periods.length === 0 ? (
        <p className="text-sub">{t("empty")}</p>
      ) : (
        <>
          <p className="mb-1.5 min-h-6 text-[15px] text-sub" aria-live="polite">
            {selected ? (
              <>
                {euros(selected.price)} · {dateTime(selected.from)}
                {selected.to > selected.from && ` – ${dateTime(selected.to)}`}
              </>
            ) : (
              <>
                {FUELS[fuel]}: {t("low")} {euros(low)}, {t("high")} {euros(high)}
              </>
            )}
          </p>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-label={`${t("title")}, ${FUELS[fuel]}: ${formatPrice(low, locale)} – ${formatPrice(high, locale)} €`}
            className="w-full touch-pan-y fill-sub text-[12.5px]"
            onPointerMove={handleMove}
            onPointerDown={handleMove}
            onPointerLeave={() => setActive(null)}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} className="stroke-line" />
                <text x={0} y={y(tick) + 4}>{formatPrice(tick, locale)}</text>
              </g>
            ))}
            <text x={PAD.left} y={HEIGHT - 6}>{dateTime(start)}</text>
            {periods.at(-1)!.to > start && (
              <text x={WIDTH - PAD.right} y={HEIGHT - 6} textAnchor="end">{dateTime(end)}</text>
            )}
            {selected && (
              <line
                x1={x(selected.from)}
                x2={x(selected.from)}
                y1={PAD.top}
                y2={HEIGHT - PAD.bottom}
                className="stroke-sub"
              />
            )}
            {periods.map((period, index) => {
              const next = periods[index + 1];
              return (
                <g key={period.from} fill="none" strokeWidth="2.5" className="stroke-best-ink">
                  <line x1={x(period.from)} x2={x(period.to)} y1={y(period.price)} y2={y(period.price)} />
                  {/* Nobody searched in between, so the time of the change is unknown. */}
                  {next && (
                    <path
                      d={`M${x(period.to)} ${y(period.price)}H${x(next.from)}V${y(next.price)}`}
                      strokeWidth="2"
                      strokeDasharray="2 4"
                    />
                  )}
                  <circle
                    cx={x(period.from)}
                    cy={y(period.price)}
                    r={index === active ? 6 : 4}
                    strokeWidth="1.5"
                    className="fill-best-ink stroke-panel"
                  />
                </g>
              );
            })}
          </svg>
          <p className="mt-1.5 text-[13px] text-sub">{t("note")}</p>
          <details className="mt-1 text-[15px]">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">
              {t("table")}
            </summary>
            <table className="w-full text-left">
              <tbody>
                {periods.toReversed().map((period) => (
                  <tr key={period.from} className="border-t">
                    <td className="py-1.5">{dateTime(period.from)}</td>
                    <td className="py-1.5 text-right font-semibold">{formatPrice(period.price, locale)} €</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}
