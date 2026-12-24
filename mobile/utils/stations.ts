import axios from "axios";
import * as Location from "expo-location";
import type { TFunction } from "i18next";
import { Alert, Linking, Platform } from "react-native";
import Config from "@/constants/Config";
import type { Fuel } from "@/utils/Favorites";

export const FUELS: Record<Fuel, string> = { diesel: "Diesel", e5: "Super E5", e10: "Super E10" };
export const FUEL_KEYS = Object.keys(FUELS) as Fuel[];

export const RADII = [5, 10, 15, 25];

export interface Position {
  lat: number;
  lng: number;
}

export type Station = {
  id: string;
  name: string;
  brand: string;
  street: string;
  houseNumber: string;
  place: string;
  lat: number;
  lng: number;
  dist: number;
  isOpen: boolean;
} & Record<Fuel, number | null>;

/** Stations around a place, or null if the place is unknown. */
export async function fetchStations(
  where: Position | { location: string },
  radius: number
): Promise<{ stations: Station[]; center: Position } | null> {
  const response = await axios.get(`${Config.API_BASE_URL}/stations`, {
    params: { ...where, rad: radius, type: "all", sort: "dist" },
    validateStatus: (status) => status === 200 || status === 404,
  });
  if (response.status === 404) return null;
  if (!response.data.ok) throw new Error(response.data.message);
  return { stations: response.data.stations, center: response.data.center };
}

/** The position, or null if it is not allowed. Asks for permission only if ask is set. */
export async function locate(ask: boolean): Promise<Position | null> {
  const { granted } = ask
    ? await Location.requestForegroundPermissionsAsync()
    : await Location.getForegroundPermissionsAsync();
  if (!granted) return null;
  // Android may otherwise ask to change the location settings, even if nobody asked for the position.
  const { coords } = await Location.getCurrentPositionAsync({ mayShowUserSettingsDialog: ask });
  // Rounded to about 100 m: enough for the search, and better for privacy and caching.
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return { lat: round(coords.latitude), lng: round(coords.longitude) };
}

/** The lowest price of all open stations. */
export function cheapestPrice(stations: Station[], fuel: Fuel): number | null {
  const prices = stations.flatMap((s) => (s.isOpen && s[fuel] ? [s[fuel]] : []));
  return prices.length > 0 ? Math.min(...prices) : null;
}

/** The average price of all open stations, or null if there are too few to compare. */
export function averagePrice(stations: Station[], fuel: Fuel): number | null {
  const prices = stations.flatMap((s) => (s.isOpen && s[fuel] ? [s[fuel]] : []));
  return prices.length >= 3 ? prices.reduce((sum, price) => sum + price, 0) / prices.length : null;
}

/** Opens the route in a maps app. iOS lets the user choose one. */
export function openRoute({ lat, lng }: Position, t: TFunction) {
  const google = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  if (Platform.OS !== "ios") {
    Linking.openURL(google);
    return;
  }
  Alert.alert(t("common.directions"), t("station_detail.choose_map"), [
    { text: t("common.map_apple"), onPress: () => Linking.openURL(`https://maps.apple.com/?daddr=${lat},${lng}`) },
    // Opens the app if it is installed, otherwise the website.
    { text: t("common.map_google"), onPress: () => Linking.openURL(google) },
    { text: t("station_detail.cancel"), style: "cancel" },
  ]);
}
