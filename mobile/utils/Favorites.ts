import axios from "axios";
import Config from "@/constants/Config";
import AsyncStorage from "@react-native-async-storage/async-storage";

const FAVORITES_KEY = "favorites_stations";

export type Fuel = "diesel" | "e5" | "e10";

export type StationPrices = { status: string } & Partial<Record<Fuel, number | false>>;

export interface Target {
  fuel: Fuel;
  price: number;
}

export interface FavoriteStation {
  id: string;
  name: string;
  brand: string;
  street: string;
  place: string;
  price?: number;
  isOpen: boolean;
  lat: number;
  lng: number;
  target?: Target;
}

/** Current prices keyed by station id. The endpoint accepts at most 10 stations per request. */
export async function fetchPrices(ids: string[]): Promise<Record<string, StationPrices>> {
  const chunks: string[] = [];
  for (let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10).join(","));
  const responses = await Promise.all(
    chunks.map((chunk) => axios.get(`${Config.API_BASE_URL}/prices`, { params: { ids: chunk } }))
  );
  return Object.assign({}, ...responses.map((r) => r.data.prices));
}

/** The current price if it is at or below the station's target, otherwise null. */
export function reachedPrice(station: FavoriteStation, prices?: StationPrices): number | null {
  if (!station.target || prices?.status !== "open") return null;
  const price = prices[station.target.fuel];
  return price && price <= station.target.price ? price : null;
}

export const Favorites = {
  async getAll(): Promise<FavoriteStation[]> {
    try {
      const jsonValue = await AsyncStorage.getItem(FAVORITES_KEY);
      return jsonValue != null ? JSON.parse(jsonValue) : [];
    } catch (e) {
      console.error("Error fetching favorites:", e);
      return [];
    }
  },

  async toggle(station: FavoriteStation): Promise<boolean> {
    try {
      const favorites = await this.getAll();
      const index = favorites.findIndex((f) => f.id === station.id);

      let newFavorites;
      let isAdded = false;

      if (index >= 0) {
        newFavorites = favorites.filter((f) => f.id !== station.id);
      } else {
        newFavorites = [...favorites, station];
        isAdded = true;
      }

      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(newFavorites));
      return isAdded;
    } catch (e) {
      console.error("Error toggling favorite:", e);
      return false;
    }
  },

  async setTarget(id: string, target: Target | undefined): Promise<void> {
    const favorites = await this.getAll();
    const updated = favorites.map((f) => (f.id === id ? { ...f, target } : f));
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  },

  async isFavorite(id: string): Promise<boolean> {
    const favorites = await this.getAll();
    return favorites.some((f) => f.id === id);
  },
};
