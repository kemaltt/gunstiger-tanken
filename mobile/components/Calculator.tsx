import { View } from "react-native";
import { LitersSlider, Txt } from "@/components/ui";
import { useTheme } from "@/contexts/Settings";

/** The box with the tank size slider. */
export default function Calculator({ title, note }: { title: string; note?: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        marginTop: 12,
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 4,
        borderRadius: t.r,
        backgroundColor: t.calc,
      }}
    >
      <Txt size={18} weight={800} color={t.calcInk}>{title}</Txt>
      {note && <Txt size={14} color={t.calcInk} style={{ marginTop: 2 }}>{note}</Txt>}
      <LitersSlider track={`${t.calcInk}40`} />
    </View>
  );
}
