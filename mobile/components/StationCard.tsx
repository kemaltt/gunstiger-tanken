import { View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Price, Txt } from "@/components/ui";
import { useSettings, useTheme } from "@/contexts/Settings";
import { formatAmount, formatTenth } from "@/utils/format";
import { openRoute, type Station } from "@/utils/stations";

/** The station selected on the map. */
export default function StationCard({ station }: { station: Station }) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { fuel, liters } = useSettings();
  const price = station[fuel];
  const ink = theme.cardInk;

  return (
    <View style={{ borderRadius: theme.rcard, backgroundColor: theme.cardBg, shadowColor: "#000", shadowOpacity: 0.26, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 8, padding: 5 }}>
      <View style={{ padding: 15, borderWidth: 2, borderColor: theme.cardLine, borderRadius: theme.rcard - 5 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt accessibilityRole="header" size={23} weight={800} color={ink} numberOfLines={1}>{station.brand || station.name}</Txt>
            <Txt size={15} color={ink} numberOfLines={1} style={{ marginTop: 4 }}>{station.street} {station.houseNumber}</Txt>
            <Txt size={15} color={ink}>
              {formatTenth(station.dist, i18n.language)} km, {t(station.isOpen ? "common.open" : "common.closed")}
            </Txt>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Price value={price} size={36} color={ink} />
            {price !== null && (
              <Txt size={15} weight={600} color={ink} style={{ marginTop: 4 }}>
                {liters} l: {formatAmount(price * liters, i18n.language)} €
              </Txt>
            )}
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
          <Button
            title={t("station_detail.details")}
            outline={ink}
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: "/station/[id]", params: { id: station.id, dist: station.dist } })}
          />
          <Button title={t("station_detail.get_directions")} style={{ flex: 1.6 }} onPress={() => openRoute(station, t)} />
        </View>
      </View>
    </View>
  );
}
