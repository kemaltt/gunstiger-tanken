import { Heart } from "lucide-react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { IconButton } from "@/components/ui";
import { useFavorites } from "@/contexts/Favorites";
import { useTheme } from "@/contexts/Settings";
import type { FavoriteStation } from "@/utils/Favorites";

export function FavoriteHeart({ station, style }: { station: FavoriteStation; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { favorites, toggle } = useFavorites();
  const saved = favorites.some((f) => f.id === station.id);
  return (
    <IconButton
      label={t(saved ? "station_detail.remove_favorite" : "station_detail.add_favorite")}
      onPress={() => {
        const { id, name, brand, street, place, isOpen, lat, lng } = station;
        toggle({ id, name, brand, street, place, isOpen, lat, lng });
      }}
      style={style}
    >
      <Heart size={23} color={theme.ink} fill={saved ? theme.ink : "transparent"} />
    </IconButton>
  );
}
