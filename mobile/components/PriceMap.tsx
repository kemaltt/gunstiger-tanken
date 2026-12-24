import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { useTranslation } from "react-i18next";
import { Price } from "@/components/ui";
import { useSettings, useTheme } from "@/contexts/Settings";
import { formatPrice } from "@/utils/format";
import type { Position, Station } from "@/utils/stations";

const PIN_HEIGHT = 40;

export function Pin({ price, best, selected, closed }: { price: number | null; best: boolean; selected: boolean; closed: boolean }) {
  const t = useTheme();
  const background = best ? t.best : selected ? t.sel : t.pinBg;
  const color = best ? t.bestPin : selected ? t.selInk : t.pinInk;
  return (
    <View
      style={{
        height: PIN_HEIGHT,
        justifyContent: "center",
        paddingHorizontal: selected ? 10 : 12,
        borderWidth: selected ? 3 : 1,
        // Keeps overlapping pins apart.
        borderColor: selected ? t.ring : `${t.pinInk}59`,
        borderRadius: Math.min(t.r, PIN_HEIGHT / 2),
        borderBottomLeftRadius: Math.min(t.rpinTip, PIN_HEIGHT / 2),
        backgroundColor: background,
        opacity: closed ? 0.72 : 1,
      }}
    >
      <Price value={price} size={17} color={color} />
    </View>
  );
}

function StationMarker({ station, best, selected, onPress }: { station: Station; best: boolean; selected: boolean; onPress: () => void }) {
  const { theme, fuel } = useSettings();
  const { i18n } = useTranslation();
  const price = station[fuel];

  // Redrawing every marker all the time is slow, so only do it for a moment after a change.
  const look = [theme, price, best, selected, i18n.language].join();
  const [drawn, setDrawn] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDrawn(look), 500);
    return () => clearTimeout(timer);
  }, [look]);

  return (
    <Marker
      coordinate={{ latitude: station.lat, longitude: station.lng }}
      tracksViewChanges={drawn !== look}
      anchor={{ x: 0.5, y: 1 }}
      centerOffset={{ x: 0, y: -PIN_HEIGHT / 2 }}
      zIndex={selected ? 3 : best ? 2 : 1}
      accessibilityLabel={[station.brand || station.name, price && `${formatPrice(price, i18n.language)} €`].filter(Boolean).join(", ")}
      onPress={onPress}
    >
      <Pin price={price} best={best} selected={selected} closed={!station.isOpen} />
    </Marker>
  );
}

interface PriceMapProps {
  stations: Station[];
  center: Position;
  cheapest: number | null;
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  /** Space covered by controls above and by the station card below. */
  padding: { top: number; bottom: number };
}

export default function PriceMap({ stations, center, cheapest, selectedId, onSelect, padding }: PriceMapProps) {
  const t = useTheme();
  const { fuel } = useSettings();
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);

  // Shows all stations of a new search, but keeps the view while selecting or changing the fuel.
  const shown = useRef("");
  const key = `${center.lat},${center.lng}|${stations.map((s) => s.id).sort().join()}`;
  useEffect(() => {
    if (!ready || shown.current === key) return;
    shown.current = key;
    const points = [center, ...stations].map(({ lat, lng }) => ({ latitude: lat, longitude: lng }));
    if (points.length === 1) return;
    map.current?.fitToCoordinates(points, {
      // In addition to mapPadding.
      edgePadding: { top: 50, bottom: 10, left: 40, right: 40 },
      animated: false,
    });
  }, [ready, key, center, stations]);

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: 0.1, longitudeDelta: 0.1 }}
      onMapReady={() => setReady(true)}
      userInterfaceStyle={t.dark ? "dark" : "light"}
      showsPointsOfInterest={false}
      pitchEnabled={false}
      rotateEnabled={false}
      toolbarEnabled={false}
      // Keeps the logo and the legal notice of the map visible.
      mapPadding={{ top: padding.top, bottom: padding.bottom, left: 0, right: 0 }}
    >
      <Marker coordinate={{ latitude: center.lat, longitude: center.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={0}>
        <View style={{ padding: 11, borderRadius: 23, backgroundColor: `${t.me}38` }}>
          <View style={{ width: 22, height: 22, borderWidth: 4, borderColor: "#ffffff", borderRadius: 11, backgroundColor: t.me }} />
        </View>
      </Marker>
      {stations.map((station) => (
        <StationMarker
          key={station.id}
          station={station}
          best={station.isOpen && cheapest !== null && station[fuel] === cheapest}
          selected={station.id === selectedId}
          onPress={() => onSelect(station.id)}
        />
      ))}
    </MapView>
  );
}
