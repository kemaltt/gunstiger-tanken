import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Favorites, type FavoriteStation, type Target } from "@/utils/Favorites";

interface FavoritesContextType {
  favorites: FavoriteStation[];
  loaded: boolean;
  toggle: (station: FavoriteStation) => Promise<void>;
  setTarget: (id: string, target: Target | undefined) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextType | null>(null);

/** Keeps the saved favorites in one place, so that every screen shows the same hearts. */
export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<FavoriteStation[]>([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    setFavorites(await Favorites.getAll());
    setLoaded(true);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(
    () => ({
      favorites,
      loaded,
      toggle: async (station: FavoriteStation) => {
        await Favorites.toggle(station);
        await reload();
      },
      setTarget: async (id: string, target: Target | undefined) => {
        await Favorites.setTarget(id, target);
        await reload();
      },
    }),
    [favorites, loaded, reload]
  );
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites must be used within a FavoritesProvider");
  return context;
}
