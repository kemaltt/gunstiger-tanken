import { Pressable, View } from "react-native";
import { FavoriteHeart } from "@/components/FavoriteHeart";
import { Price, Txt } from "@/components/ui";
import { useTheme } from "@/contexts/Settings";
import type { FavoriteStation } from "@/utils/Favorites";

interface StationRowProps {
  station: FavoriteStation;
  /** Below the name. */
  subtitle: string;
  price: number | null;
  best?: boolean;
  /** Below the price. */
  note: string;
  noteColor?: string;
  onPress: () => void;
  children?: React.ReactNode;
}

export default function StationRow(props: StationRowProps) {
  const t = useTheme();
  const { station, price } = props;
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: t.line }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Pressable
          accessibilityRole="button"
          onPress={props.onPress}
          style={{ flex: 1, minWidth: 0, minHeight: 70, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt size={18} weight={700} numberOfLines={1}>{station.brand || station.name}</Txt>
            <Txt size={14} color={t.sub} numberOfLines={1}>{props.subtitle}</Txt>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Price value={price} size={25} color={props.best ? t.bestInk : t.ink} />
            <Txt size={14} weight={600} color={props.noteColor ?? t.sub}>{props.note}</Txt>
          </View>
        </Pressable>
        <FavoriteHeart station={station} style={{ marginRight: -12 }} />
      </View>
      {props.children}
    </View>
  );
}
