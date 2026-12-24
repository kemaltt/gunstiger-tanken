import { TANK_LITERS } from "@/lib/comparison";

export const THEMES = ["autobahn", "karte", "nacht"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_COOKIE = "theme";
export const LITERS_COOKIE = "liters";

export const MIN_LITERS = 10;
export const MAX_LITERS = 90;

export const parseTheme = (value: string | undefined): Theme =>
  THEMES.find((theme) => theme === value) ?? "karte";

export function parseLiters(value: string | undefined): number {
  const liters = Number(value);
  return Number.isInteger(liters) && liters >= MIN_LITERS && liters <= MAX_LITERS
    ? liters
    : TANK_LITERS;
}
