import { prisma } from "@/lib/prisma";
import type { Fuel } from "@/lib/search";

type Prices = Record<Fuel, number | null>;

/** A price that was observed from `from` to `to` (Unix time in milliseconds). */
export type PricePeriod = Prices & { from: number; to: number };

const DAY_MS = 24 * 60 * 60 * 1000;
export const HISTORY_DAYS = 7;
const RETENTION_DAYS = 90;

/**
 * Stores prices that user requests fetched anyway. A row covers the time in which
 * a station's prices were seen unchanged, so only changes add rows.
 */
export async function recordPrices(prices: (Prices & { id: string })[]): Promise<void> {
  const known = prices
    .filter((p) => p.e5 !== null || p.e10 !== null || p.diesel !== null)
    .map(({ id, e5, e10, diesel }) => ({ id, e5, e10, diesel }));
  if (known.length === 0) return;

  const now = new Date();
  const json = JSON.stringify(known);

  try {
    await prisma.$executeRaw`
      WITH seen AS (
        SELECT v.*, last."firstSeen",
          (last."e5", last."e10", last."diesel") IS NOT DISTINCT FROM (v.e5, v.e10, v.diesel)
            AND last."firstSeen" IS NOT NULL AS unchanged
        FROM jsonb_to_recordset(${json}::jsonb)
          AS v(id text, e5 float8, e10 float8, diesel float8)
        LEFT JOIN LATERAL (
          SELECT * FROM "PriceRecord" p WHERE p."stationId" = v.id
          ORDER BY p."firstSeen" DESC LIMIT 1
        ) last ON true
      ), extended AS (
        UPDATE "PriceRecord" p SET "lastSeen" = ${now.getTime()}::bigint
        FROM seen
        WHERE seen.unchanged AND p."stationId" = seen.id AND p."firstSeen" = seen."firstSeen"
      )
      INSERT INTO "PriceRecord" ("stationId", "firstSeen", "lastSeen", "e5", "e10", "diesel")
      SELECT id, ${now.getTime()}::bigint, ${now.getTime()}::bigint, e5, e10, diesel
      FROM seen WHERE NOT unchanged
      ON CONFLICT DO NOTHING`;

    if (Math.random() < 0.01) {
      await prisma.priceRecord.deleteMany({
        where: { lastSeen: { lt: now.getTime() - RETENTION_DAYS * DAY_MS } },
      });
    }
  } catch (error) {
    // History is optional and must never break a search.
    console.error("Recording prices failed:", error);
  }
}

export async function getPriceHistory(stationId: string): Promise<PricePeriod[]> {
  try {
    const rows = await prisma.priceRecord.findMany({
      where: { stationId, lastSeen: { gte: Date.now() - HISTORY_DAYS * DAY_MS } },
      orderBy: { firstSeen: "asc" },
    });
    return rows.map((row) => ({
      from: Number(row.firstSeen),
      to: Number(row.lastSeen),
      e5: row.e5,
      e10: row.e10,
      diesel: row.diesel,
    }));
  } catch (error) {
    console.error("Reading price history failed:", error);
    return [];
  }
}
