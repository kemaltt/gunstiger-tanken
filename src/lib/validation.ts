export const MIN_PASSWORD_LENGTH = 8;
// bcrypt silently ignores everything after 72 bytes.
const MAX_PASSWORD_BYTES = 72;

const EMAIL_PATTERN = /^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[^\s@<>(),;:"[\]\\]+$/;
const STATION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Returns the trimmed address, or null if it is not a plausible email. */
export function parseEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim();
  return email.length <= 254 && EMAIL_PATTERN.test(email) ? email : null;
}

export function isValidPassword(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= MIN_PASSWORD_LENGTH &&
    new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES
  );
}

/** Parses a fuel price in EUR per litre, with a comma or a point; null if implausible. */
export function parsePrice(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim().replace(",", ".");
  const price = Number(text);
  return /^\d(\.\d{1,3})?$/.test(text) && price >= 0.5 ? price : null;
}

export function isStationId(value: unknown): value is string {
  return typeof value === "string" && STATION_ID_PATTERN.test(value);
}
