export const COMPLAINT_TYPES = {
  wrongStatusOpen: "none",
  wrongStatusClosed: "none",
  wrongPriceE5: "price",
  wrongPriceE10: "price",
  wrongPriceDiesel: "price",
  wrongPetrolStationName: "text",
  wrongPetrolStationBrand: "text",
  wrongPetrolStationStreet: "text",
  wrongPetrolStationHouseNumber: "text",
  wrongPetrolStationPostcode: "postcode",
  wrongPetrolStationPlace: "text",
  wrongPetrolStationLocation: "location",
} as const;

export type ComplaintType = keyof typeof COMPLAINT_TYPES;

export interface ComplaintData {
  id: string; // station id
  type: ComplaintType;
  correction?: string;
  ts?: number; // Unix time in seconds
}

export const isComplaintType = (value: unknown): value is ComplaintType =>
  typeof value === "string" && Object.hasOwn(COMPLAINT_TYPES, value);

/**
 * Normalizes the correction to the format TankerKoenig expects for the type.
 * Returns undefined when the type takes no correction and null when it is invalid.
 */
export function parseCorrection(
  type: ComplaintType,
  value: unknown
): string | undefined | null {
  const kind = COMPLAINT_TYPES[type];
  if (kind === "none") return undefined;
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim();

  switch (kind) {
    case "price": {
      const price = text.replace(",", ".");
      return /^\d\.\d{1,3}$/.test(price) && Number(price) >= 0.5 ? price : null;
    }
    case "postcode":
      return /^\d{5}$/.test(text) ? text : null;
    case "location": {
      const match = /^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(text);
      if (!match || Math.abs(+match[1]) > 90 || Math.abs(+match[2]) > 180) return null;
      return `${match[1]},${match[2]}`;
    }
    case "text":
      return text && text.length <= 200 ? text : null;
  }
}
