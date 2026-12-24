"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { getFavoriteIds, toggleFavorite } from "@/actions/favorites";

interface FavoritesContextType {
  isFavoritesOpen: boolean;
  openFavorites: () => void;
  closeFavorites: () => void;
  isFavorite: (stationId: string) => boolean;
  /** Returns the new state, or null if it could not be saved. */
  toggle: (stationId: string) => Promise<boolean | null>;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  // Loaded once for all stations, together with the user they belong to.
  const [saved, setSaved] = useState<{ userId?: string; ids: Set<string> }>({ ids: new Set() });

  useEffect(() => {
    if (!userId) return;
    getFavoriteIds()
      .then((ids) => setSaved({ userId, ids: new Set(ids) }))
      .catch(() => {});
  }, [userId]);

  const openFavorites = useCallback(() => setIsFavoritesOpen(true), []);
  const closeFavorites = useCallback(() => setIsFavoritesOpen(false), []);

  const isFavorite = useCallback(
    (stationId: string) => saved.userId !== undefined && saved.userId === userId && saved.ids.has(stationId),
    [saved, userId]
  );

  const toggle = useCallback(async (stationId: string) => {
    const result = await toggleFavorite(stationId).catch(() => null);
    if (!result?.success) return null;
    const added = result.isFavorite ?? false;
    setSaved((current) => {
      const ids = new Set(current.ids);
      if (added) ids.add(stationId);
      else ids.delete(stationId);
      return { userId, ids };
    });
    return added;
  }, [userId]);

  return (
    <FavoritesContext.Provider value={{ isFavoritesOpen, openFavorites, closeFavorites, isFavorite, toggle }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (context === undefined) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }
  return context;
}
