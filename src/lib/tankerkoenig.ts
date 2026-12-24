import type { ComplaintData } from "./complaint";
import { getMockStations } from "./mock-tankerkoenig";
import { recordPrices } from "./price-history";
import { fetchCached } from "./upstream";

const API_KEY = process.env.TANKERKOENIG_API_KEY;
const BASE_URL = "https://creativecommons.tankerkoenig.de/json/list.php";
const PRICES_URL = "https://creativecommons.tankerkoenig.de/json/prices.php";
const COMPLAINT_URL =
  "https://creativecommons.tankerkoenig.de/json/complaint.php";

export interface TankerKoenigStation {
  id: string;
  name: string;
  brand: string;
  street: string;
  place: string;
  lat: number;
  lng: number;
  dist: number;
  price: number | null;
  // null: not sold or no price available
  diesel: number | null;
  e5: number | null;
  e10: number | null;
  isOpen: boolean;
  houseNumber: string;
  postCode: string;
}

export interface StationDetails extends Omit<TankerKoenigStation, "dist" | "price"> {
  openingTimes: { text: string; start: string; end: string }[];
  overrides: string[];
  wholeDay: boolean;
}

export type StationPrices = { status: "open" | "closed" | "no prices" } & Partial<
  Record<"e5" | "e10" | "diesel", number | false>
>;

const toPrice = (value: unknown) =>
  typeof value === "number" && value > 0 ? value : null;

const toPrices = (station: { id: string; e5?: unknown; e10?: unknown; diesel?: unknown }) => ({
  id: station.id,
  e5: toPrice(station.e5),
  e10: toPrice(station.e10),
  diesel: toPrice(station.diesel),
});

const FUEL_TYPES = ["e5", "e10", "diesel", "all"];
const DEFAULT_RADIUS_KM = 5;
const MAX_RADIUS_KM = 25; // limit of the TankerKoenig API

export async function getStations(
  lat: number,
  lng: number,
  type: "e5" | "e10" | "diesel" | "all" = "diesel",
  rad: number = 5,
  sort: "price" | "dist" = "price"
): Promise<TankerKoenigStation[]> {
  // Callers pass values from the query string, so do not rely on the types.
  if (!FUEL_TYPES.includes(type)) type = "all";
  rad = Number.isFinite(rad)
    ? Math.min(Math.max(rad, 1), MAX_RADIUS_KM)
    : DEFAULT_RADIUS_KM;

  if (!API_KEY) {
    // Never show invented prices to real users.
    if (process.env.NODE_ENV === "production") {
      throw new Error("TANKERKOENIG_API_KEY is missing");
    }
    console.warn("No API Key found. Using Mock Data Service.");
    return getMockStations(lat, lng, rad);
  }

  // Always request all fuels, so that every search shares one cache entry and the
  // price history gets complete rows. The API sorts these results by distance.
  const url = `${BASE_URL}?lat=${lat}&lng=${lng}&rad=${rad}&sort=dist&type=all&apikey=${API_KEY}`;

  try {
    const data = await fetchCached<{ ok: boolean; stations: TankerKoenigStation[] }>(
      url,
      5 * 60 * 1000,
      ({ stations }) => {
        void recordPrices(stations.filter((s) => s.isOpen).map(toPrices));
      }
    );

    const stations = data.stations.map((station) => {
      const prices = toPrices(station);
      return {
        ...prices,
        name: station.name,
        brand: station.brand,
        street: station.street,
        place: station.place,
        lat: station.lat,
        lng: station.lng,
        dist: station.dist,
        price: prices[type === "all" ? "diesel" : type],
        isOpen: station.isOpen,
        houseNumber: station.houseNumber,
        postCode: station.postCode,
      };
    });

    if (sort === "price") {
      stations.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    }

    return stations;
  } catch (error) {
    console.error("Failed to fetch stations:", error);
    throw error;
  }
}

export async function getStationDetail(id: string): Promise<StationDetails> {
  if (!API_KEY) {
    throw new Error("API Key is missing");
  }

  const DETAIL_URL = "https://creativecommons.tankerkoenig.de/json/detail.php";
  const url = `${DETAIL_URL}?id=${encodeURIComponent(id)}&apikey=${API_KEY}`;

  try {
    const { station } = await fetchCached<{ ok: boolean; station: StationDetails }>(
      url,
      60 * 1000,
      ({ station }) => {
        if (station.isOpen) void recordPrices([toPrices(station)]);
      }
    );
    return {
      ...station,
      ...toPrices(station),
      openingTimes: station.openingTimes ?? [],
      overrides: station.overrides ?? [],
      wholeDay: station.wholeDay === true,
    };
  } catch (error) {
    console.error("Failed to fetch station detail:", error);
    throw error;
  }
}

export async function getPrices(ids: string[]): Promise<Record<string, StationPrices>> {
  if (!API_KEY) {
    throw new Error("API Key is missing");
  }

  // Limit to 10 IDs as per API
  const limitedIds = ids.slice(0, 10).sort(); // sorted for better cache hits
  const url = `${PRICES_URL}?ids=${limitedIds.map(encodeURIComponent).join(",")}&apikey=${API_KEY}`;

  try {
    const { prices } = await fetchCached<{ ok: boolean; prices: Record<string, StationPrices> }>(
      url,
      60 * 1000,
      ({ prices }) => {
        const open = Object.entries(prices).filter(([, price]) => price.status === "open");
        void recordPrices(open.map(([id, price]) => toPrices({ id, ...price })));
      }
    );
    return prices;
  } catch (error) {
    console.error("Failed to fetch prices:", error);
    throw error;
  }
}

export async function sendComplaint(
  complaint: ComplaintData
): Promise<boolean> {
  if (!API_KEY) {
    console.warn("Mocking complaint submission (No API Key)");
    return true;
  }

  const params = new URLSearchParams();
  params.append("apikey", API_KEY);
  params.append("id", complaint.id);
  params.append("type", complaint.type);
  if (complaint.correction) {
    params.append("correction", complaint.correction);
  }
  if (complaint.ts) {
    params.append("ts", complaint.ts.toString());
  }

  try {
    const response = await fetch(COMPLAINT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    if (!response.ok) return false;
    const data = await response.json();
    return data.ok === true;
  } catch (error) {
    console.error("Complaint error:", error);
    return false;
  }
}
