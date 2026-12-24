export const TANK_LITERS = 50;
const MIN_STATIONS = 3;

export interface Comparison {
  average: number;
  cheapest: number;
}

/** Average and lowest price of the open stations; null if there are too few to compare. */
export function comparePrices(
  stations: { price: number | null; isOpen: boolean }[]
): Comparison | null {
  const prices = stations.flatMap((s) => (s.isOpen && s.price !== null ? [s.price] : []));
  if (prices.length < MIN_STATIONS) return null;
  return {
    average: prices.reduce((sum, price) => sum + price, 0) / prices.length,
    cheapest: Math.min(...prices),
  };
}

/** Difference to the average in cents, rounded to one decimal. */
export const centsFromAverage = (price: number, average: number) =>
  Math.round((price - average) * 1000) / 10;
