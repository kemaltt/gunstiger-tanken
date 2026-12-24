"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { LITERS_COOKIE, THEME_COOKIE, type Theme } from "@/lib/settings";

interface SettingsContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  liters: number;
  setLiters: (liters: number) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

// Cookies rather than localStorage, so that the server already renders the right theme.
function remember(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function SettingsProvider({
  initialTheme,
  initialLiters,
  children,
}: {
  initialTheme: Theme;
  initialLiters: number;
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState(initialTheme);
  const [liters, setLitersState] = useState(initialLiters);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    remember(THEME_COOKIE, next);
  }, []);

  const setLiters = useCallback((next: number) => {
    setLitersState(next);
    remember(LITERS_COOKIE, String(next));
  }, []);

  return (
    <SettingsContext.Provider value={{ theme, setTheme, liters, setLiters }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
