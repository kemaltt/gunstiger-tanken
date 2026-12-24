"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { PricePeriod } from "@/lib/price-history";
import { FUELS, type Fuel } from "@/lib/search";

const WIDTH = 640;
const HEIGHT = 200;
const PAD = { top: 12, right: 12, bottom: 30, left: 60 };
const LINE = "#0078BE";

export function PriceHistory({ history, initialFuel }: { history: PricePeriod[]; initialFuel: Fuel }) {
  const t = useTranslations('PriceHistory');
  const locale = useLocale();
  const [fuel, setFuel] = useState(initialFuel);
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

  return (
    <section className="border-t border-gray-100 p-6 text-gray-700">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-bold text-[#003050]">{t('title')}</h3>
        <div className="flex gap-2">
          {(Object.keys(FUELS) as Fuel[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={fuel === key}
              onClick={() => {
                setFuel(key);
                setActive(null);
              }}
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                fuel === key ? "bg-[#0078BE] text-white" : "bg-gray-100 hover:bg-gray-200"
              }`}
            >
              {FUELS[key]}
            </button>
          ))}
        </div>
      </div>

      {periods.length === 0 ? (
        <p className="text-sm">{t('empty')}</p>
      ) : (
        <>
          <p className="mb-2 min-h-5 text-sm" aria-live="polite">
            {selected ? (
              <>
                <strong className="text-[#003050]">{selected.price.toFixed(3)} €</strong>
                {" · "}{dateTime(selected.from)}
                {selected.to > selected.from && ` – ${dateTime(selected.to)}`}
              </>
            ) : (
              <>
                {t('low')} <strong className="text-[#003050]">{low.toFixed(3)} €</strong>
                {" · "}
                {t('high')} <strong className="text-[#003050]">{high.toFixed(3)} €</strong>
              </>
            )}
          </p>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-label={`${t('title')}, ${FUELS[fuel]}: ${low.toFixed(3)} – ${high.toFixed(3)} €`}
            className="w-full touch-pan-y"
            onPointerMove={handleMove}
            onPointerDown={handleMove}
            onPointerLeave={() => setActive(null)}
          >
            {/* Text shrinks with the chart on phones, hence the larger size there. */}
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="#e5e7eb" />
                <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" className="text-[22px] sm:text-[12px]" fill="#6b7280">
                  {tick.toFixed(2)}
                </text>
              </g>
            ))}
            <text x={PAD.left} y={HEIGHT - 6} className="text-[22px] sm:text-[12px]" fill="#6b7280">{dateTime(start)}</text>
            {periods.at(-1)!.to > start && (
              <text x={WIDTH - PAD.right} y={HEIGHT - 6} textAnchor="end" className="text-[22px] sm:text-[12px]" fill="#6b7280">
                {dateTime(end)}
              </text>
            )}
            {selected && (
              <line x1={x(selected.from)} x2={x(selected.from)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="#9ca3af" />
            )}
            {periods.map((period, index) => {
              const next = periods[index + 1];
              return (
                <g key={period.from} stroke={LINE} strokeWidth="2" fill="none">
                  <line x1={x(period.from)} x2={x(period.to)} y1={y(period.price)} y2={y(period.price)} />
                  {/* Nobody searched in between, so the time of the change is unknown. */}
                  {next && (
                    <path
                      d={`M${x(period.to)} ${y(period.price)}H${x(next.from)}V${y(next.price)}`}
                      strokeDasharray="2 4"
                    />
                  )}
                  <circle cx={x(period.from)} cy={y(period.price)} r={index === active ? 6 : 4} fill={LINE} stroke="white" />
                </g>
              );
            })}
          </svg>
          <p className="mt-2 text-xs text-gray-500">{t('note')}</p>
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-[#0078BE]">{t('table')}</summary>
            <table className="mt-2 w-full text-left">
              <tbody>
                {periods.toReversed().map((period) => (
                  <tr key={period.from} className="border-t border-gray-100">
                    <td className="py-1">{dateTime(period.from)}</td>
                    <td className="py-1 text-right font-mono">{period.price.toFixed(3)} €</td>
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
