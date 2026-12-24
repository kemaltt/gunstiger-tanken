import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { THEMES, themes, type Theme, type ThemeName } from "@/constants/themes";
import type { Fuel } from "@/utils/Favorites";
import { FUEL_KEYS } from "@/utils/stations";

export const MIN_LITERS = 10;
export const MAX_LITERS = 90;

interface Settings {
  theme: ThemeName;
  fuel: Fuel;
  liters: number;
}

const SETTINGS_KEY = "settings";
const DEFAULTS: Settings = { theme: "karte", fuel: "diesel", liters: 50 };

/** Stored values may come from another version of the app. */
function parse(text: string | null): Settings {
  const saved: Partial<Settings> = text ? JSON.parse(text) : {};
  const liters = Number(saved.liters);
  return {
    theme: THEMES.find((theme) => theme === saved.theme) ?? DEFAULTS.theme,
    fuel: FUEL_KEYS.find((fuel) => fuel === saved.fuel) ?? DEFAULTS.fuel,
    liters: liters >= MIN_LITERS && liters <= MAX_LITERS ? liters : DEFAULTS.liters,
  };
}

const SettingsContext = createContext<
  (Settings & { update: (changes: Partial<Settings>) => void }) | null
>(null);

/** Renders nothing until the settings are loaded, so that no other theme flashes up. */
export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY)
      .then(parse)
      .catch(() => DEFAULTS)
      .then(setSettings);
  }, []);

  useEffect(() => {
    if (settings) AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)).catch(() => {});
  }, [settings]);

  const update = useCallback(
    (changes: Partial<Settings>) => setSettings((current) => current && { ...current, ...changes }),
    []
  );

  const value = useMemo(() => settings && { ...settings, update }, [settings, update]);
  if (!value) return null;
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used within a SettingsProvider");
  return context;
}

export const useTheme = (): Theme => themes[useSettings().theme];
