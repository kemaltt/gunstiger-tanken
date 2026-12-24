"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useFavorites } from "@/contexts/FavoritesContext";
import { useSidebar } from "@/contexts/SidebarContext";

export function FavoriteButton({ stationId, className = "" }: { stationId: string; className?: string }) {
  const { data: session } = useSession();
  const { openSidebar } = useSidebar();
  const { isFavorite, toggle } = useFavorites();
  const [loading, setLoading] = useState(false);
  const t = useTranslations("StationDetail");
  const tErrors = useTranslations("Errors");
  const favorite = isFavorite(stationId);
  const label = !session ? t("loginToAdd") : favorite ? t("removeFromFavorites") : t("addToFavorites");

  const handleClick = async () => {
    if (!session) {
      openSidebar();
      return;
    }
    setLoading(true);
    const added = await toggle(stationId);
    setLoading(false);
    if (added === null) toast.error(tErrors("favoriteFailed"));
    else toast.success(added ? t("added") : t("removed"));
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      aria-label={label}
      title={label}
      className={`flex h-12 w-12 shrink-0 items-center justify-center disabled:opacity-50 ${className}`}
    >
      <Star className={`h-6 w-6 ${favorite ? "fill-current" : ""}`} />
    </button>
  );
}
