import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

interface Limit {
  max: number;
  windowSeconds: number;
}

const MAX_MEMORY_KEYS = 10_000;
const DB_RETRY_MS = 5 * 60 * 1000;

const memory = new Map<string, { count: number; expiresAt: number }>();
let dbDisabledUntil = 0;

export function getClientIp(headers: Headers): string {
  // The reverse proxy must overwrite this header, otherwise clients can spoof it.
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

/** Per-instance limiter. Cheap, suitable for high-volume read endpoints. */
export function checkMemoryLimit(key: string, limit: Limit): boolean {
  const now = Date.now();
  const entry = memory.get(key);

  if (entry && entry.expiresAt > now) {
    entry.count += 1;
    return entry.count <= limit.max;
  }

  if (memory.size >= MAX_MEMORY_KEYS) {
    for (const [k, v] of memory) {
      if (v.expiresAt <= now) memory.delete(k);
    }
    if (memory.size >= MAX_MEMORY_KEYS) {
      memory.delete(memory.keys().next().value as string);
    }
  }

  memory.set(key, { count: 1, expiresAt: now + limit.windowSeconds * 1000 });
  return true;
}

/**
 * Limiter shared by all instances through the database. Falls back to the
 * per-instance limiter while the RateLimit table is unavailable.
 */
export async function checkRateLimit(key: string, limit: Limit): Promise<boolean> {
  const now = Date.now();
  if (now < dbDisabledUntil) return checkMemoryLimit(key, limit);

  // Hashed so that no email or IP addresses are stored.
  const id = createHash("sha256").update(key).digest("hex");
  const expiresAt = now + limit.windowSeconds * 1000;

  try {
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "expiresAt")
      VALUES (${id}, 1, ${expiresAt}::bigint)
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."expiresAt" <= ${now}::bigint
          THEN 1 ELSE "RateLimit"."count" + 1 END,
        "expiresAt" = CASE WHEN "RateLimit"."expiresAt" <= ${now}::bigint
          THEN EXCLUDED."expiresAt" ELSE "RateLimit"."expiresAt" END
      RETURNING "count"`;

    if (Math.random() < 0.01) {
      await prisma.rateLimit.deleteMany({ where: { expiresAt: { lte: now } } });
    }
    return rows[0].count <= limit.max;
  } catch (error) {
    dbDisabledUntil = now + DB_RETRY_MS;
    console.error("RateLimit table unavailable, using in-memory limits:", error);
    return checkMemoryLimit(key, limit);
  }
}

const MAIL_PER_EMAIL: Limit = { max: 3, windowSeconds: 15 * 60 };
const MAIL_PER_IP: Limit = { max: 10, windowSeconds: 60 * 60 };

/** Shared budget for every action that sends mail to a user-supplied address. */
export async function checkMailLimit(headers: Headers, email: string) {
  return (
    (await checkRateLimit(`mail:ip:${getClientIp(headers)}`, MAIL_PER_IP)) &&
    (await checkRateLimit(`mail:to:${email.toLowerCase()}`, MAIL_PER_EMAIL))
  );
}
