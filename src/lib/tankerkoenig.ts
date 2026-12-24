import type { ComplaintData } from "./complaint";
import { getMockStations } from "./mock-tankerkoenig";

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

  const apiSort = type === "all" ? "dist" : sort;
  const url = `${BASE_URL}?lat=${lat}&lng=${lng}&rad=${rad}&sort=${apiSort}&type=${type}&apikey=${API_KEY}`;

  try {
    const response = await fetch(url, { next: { revalidate: 300 } });
    if (!response.ok) {
      throw new Error(`TankerKoenig API HTTP Error: ${response.status}`);
    }

    const data = await response.json();
    if (!data.ok) {
      throw new Error(`TankerKoenig API Error: ${data.message}`);
    }

    const stations: TankerKoenigStation[] = data.stations.map(
      (station: TankerKoenigStation) => ({
        id: station.id,
        name: station.name,
        brand: station.brand,
        street: station.street,
        place: station.place,
        lat: station.lat,
        lng: station.lng,
        dist: station.dist,
        price: toPrice(station.price ?? station[type === "all" ? "diesel" : type]),
        diesel: toPrice(station.diesel),
        e5: toPrice(station.e5),
        e10: toPrice(station.e10),
        isOpen: station.isOpen,
        houseNumber: station.houseNumber,
        postCode: station.postCode,
      })
    );

    // The API ignores the sort order for type "all".
    if (type === "all" && sort === "price") {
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
    const response = await fetch(url, { next: { revalidate: 60 } }); // Cache for 1 minute
    if (!response.ok) {
      throw new Error(
        `TankerKoenig Detail API HTTP Error: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    if (!data.ok) {
      throw new Error(data.message || "Station not found");
    }

    const station = data.station;
    return {
      ...station,
      diesel: toPrice(station.diesel),
      e5: toPrice(station.e5),
      e10: toPrice(station.e10),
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
    const response = await fetch(url, { next: { revalidate: 60 } });
    if (!response.ok) {
      throw new Error(`Price Fetch HTTP Error: ${response.status}`);
    }
    const data = await response.json();
    if (!data.ok) {
      throw new Error(data.message || "Failed to fetch prices");
    }
    return data.prices;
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
