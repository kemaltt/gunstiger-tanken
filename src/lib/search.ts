export const FUELS = { diesel: "Diesel", e5: "Super E5", e10: "Super E10" } as const;
export type Fuel = keyof typeof FUELS;

export const RADII = [1, 2, 5, 10, 15, 20, 25];

export interface Search {
  q?: string;
  lat?: number;
  lng?: number;
  type: Fuel;
  r: number;
  sort: "price" | "dist";
  open: boolean;
  /** What phones show; larger screens always show both. */
  view: "list" | "map";
}

type RawParams = Record<string, string | string[] | undefined>;

export function parseSearch(params: RawParams): Search {
  const get = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const lat = parseFloat(get("lat") ?? "");
  const lng = parseFloat(get("lng") ?? "");
  const hasPosition = Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const type = get("type") ?? "";

  return {
    q: get("q")?.trim() || undefined,
    lat: hasPosition ? lat : undefined,
    lng: hasPosition ? lng : undefined,
    type: Object.hasOwn(FUELS, type) ? (type as Fuel) : "diesel",
    r: RADII.find((km) => String(km) === get("r")) ?? 5,
    sort: get("sort") === "dist" ? "dist" : "price",
    open: get("open") === "1",
    view: get("view") === "map" ? "map" : "list",
  };
}

export function searchHref(search: Search, stationId?: string): string {
  const params = new URLSearchParams();
  if (search.q) {
    params.set("q", search.q);
  } else if (search.lat !== undefined && search.lng !== undefined) {
    params.set("lat", String(search.lat));
    params.set("lng", String(search.lng));
  }
  params.set("type", search.type);
  params.set("r", String(search.r));
  if (search.sort !== "price") params.set("sort", search.sort);
  if (search.open) params.set("open", "1");
  if (search.view !== "list") params.set("view", search.view);
  if (stationId) params.set("id", stationId);
  return `/?${params}`;
}
