import { Linking } from "react-native";
import { Txt } from "@/components/ui";
import { useTheme } from "@/contexts/Settings";

/** The TankerKoenig licence (CC BY 4.0) requires this attribution. */
export default function Attribution({ margin = 18 }: { margin?: number }) {
  const t = useTheme();
  return (
    <Txt
      size={13}
      color={t.sub}
      accessibilityRole="link"
      style={{ textAlign: "center", marginVertical: margin }}
      onPress={() => Linking.openURL("https://www.tankerkoenig.de")}
    >
      Tankerkönig / MTS-K (CC BY 4.0)
    </Txt>
  );
}
