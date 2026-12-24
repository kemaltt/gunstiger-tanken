import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";
import { useTheme } from "@/contexts/Settings";
import type { Fuel } from "@/utils/Favorites";
import { formatPrice } from "@/utils/format";

function Sky({ stops }: { stops: [offset: number, color: string][] }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 1 1" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          {stops.map(([offset, color], index) => (
            <Stop key={index} offset={offset} stopColor={color} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width="1" height="1" fill="url(#sky)" />
    </Svg>
  );
}

export function MapScene() {
  const t = useTheme();
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 1000 820" preserveAspectRatio="xMidYMid slice">
      <Path d="M0 0h260l-40 150L90 210 0 180z" fill={t.park} />
      <Path d="M610 560l190-40 90 110-70 130-190 10z" fill={t.park} />
      <Path d="M430 90l90-20 40 80-70 50-70-30z" fill={t.park} />
      <Path d="M-20 700C140 640 220 720 360 640S500 440 640 400s220 40 400-90" fill="none" stroke={t.water} strokeWidth="46" />
      <G fill="none" stroke={t.road} strokeWidth="9"><Path d="M120 0l70 820M300 0l-20 820M470 0l40 820M690 0l-50 820M860 0l40 820M0 120l1000-50M0 300l1000 40M0 450l1000-60M0 590l1000 60M0 760l1000-40" /></G>
      <G fill="none" stroke={t.road} strokeWidth="20" strokeLinecap="round"><Path d="M-20 240C240 220 420 300 560 390s260 180 460 210M560 390C600 240 640 120 760-20M560 390C480 520 420 660 400 840" /></G>
      <G fill="none" stroke={t.main} strokeWidth="13" strokeLinecap="round"><Path d="M-20 240C240 220 420 300 560 390s260 180 460 210M560 390C600 240 640 120 760-20" /></G>
    </Svg>
  );
}

export function RoadScene() {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Sky stops={[[0, "#a9d3f2"], [0.75, "#e9f4fb"], [1, "#e9f4fb"]]} />
      <Svg width="100%" height={250} style={styles.bottom} viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice">
        <Path d="M0 210C180 150 330 170 520 205S900 130 1100 165s240 20 340-5V420H0z" fill="#a5c9c4" />
        <Path d="M0 262c220-60 420-20 640 0s420-70 800-20v178H0z" fill="#6fa58f" />
        <Path d="M0 320c300-40 520-24 720-22s480-22 720 14v108H0z" fill="#4a8571" />
        <Path d="M676 296h88L1130 420H310z" fill="#4b5563" />
        <Path d="M676 296h6L352 420h-42zM758 296h6l366 124h-42z" fill="#ffffff" />
        <Path d="M718 300h4l3 14h-10zM713 324h14l4 24h-22zM706 362h28l8 58h-44z" fill="#ffffff" />
      </Svg>
    </View>
  );
}

/** Width to height of the night scene. */
export const NIGHT_RATIO = 834 / 500;

/** Without prices the board stays empty: invented ones could be mistaken for real ones. */
export function NightScene({ prices }: { prices?: Record<Fuel, number | null> }) {
  const t = useTheme();
  const { i18n } = useTranslation();
  const board = (fuel: Fuel) => {
    const price = prices?.[fuel];
    if (!price) return "–,––⁹";
    const text = formatPrice(price, i18n.language);
    return text.slice(0, -1) + "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(text.slice(-1))];
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <Sky stops={[[0, "#06222a"], [0.58, "#15555b"], [0.84, "#e79c84"], [0.84, "#1b4248"], [1, "#1b4248"]]} />
      <Svg style={[styles.bottom, { width: "100%", aspectRatio: NIGHT_RATIO }]} viewBox="606 262 834 500" preserveAspectRatio="xMidYMax meet">
        <Defs>
        <LinearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#ffe9cc" stopOpacity="0.75" /><Stop offset="1" stopColor="#ffe9cc" stopOpacity="0" /></LinearGradient>
        <LinearGradient id="asphalt" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#1b4248" /><Stop offset="1" stopColor="#0a2a30" /></LinearGradient>
        </Defs>
        <G fill="#d9efe9"><Circle cx="720" cy="90" r="2" /><Circle cx="880" cy="170" r="2.500" /><Circle cx="1040" cy="110" r="2" /><Circle cx="960" cy="240" r="1.500" /></G>
        <Path d="M0 590c120-50 210-34 330-14s230-52 380-30 260-44 420-16 210-20 310-6v120H0z" fill="#2b6a6c" />
        <Path d="M0 640c80-40 130-44 190-22s120-40 200-14 160-22 240 4 200-30 330-6 300-18 480 6v80H0z" fill="#103f46" />
        <Path d="M0 660h1440v140H0z" fill="url(#asphalt)" />
        <Path d="M930 470h400v192H930z" fill="#0d353c" />
        <Path d="M930 470h400v26H930z" fill="#ff6a55" />
        <Path d="M948 512h110v118H948zM1070 512h110v118h-110zM1250 512h64v118h-64z" fill="#ffd9a6" />
        <Path d="M1192 512h46v150h-46z" fill="#fff0d6" />
        <Path d="M948 582h232v10H948zM948 548h232v7H948z" fill="#d99b6c" />
        <Path d="M800 408h590l50 330H730z" fill="url(#cone)" />
        <Path d="M888 402h20v264h-20zM1282 402h20v264h-20z" fill="#d4e2de" />
        <Path d="M901 402h7v264h-7zM1295 402h7v264h-7z" fill="#7fa09f" />
        <Path d="M770 340h650v52H770z" fill="#ff6a55" />
        <Path d="M770 340h650v9H770z" fill="#ff9a86" />
        <Path d="M770 378h650v14H770z" fill="#cf4838" />
        <Path d="M786 392h618l-26 18H812z" fill="#fff4e2" />
        <G><Path d="M858 660h90v14h-90zM1246 660h90v14h-90z" fill="#5f8583" /><Path d="M872 550a10 10 0 0 1 10-10h42a10 10 0 0 1 10 10v110h-62zM1260 550a10 10 0 0 1 10-10h42a10 10 0 0 1 10 10v110h-62z" fill="#f3f7f4" /><Path d="M920 540h4a10 10 0 0 1 10 10v110h-14zM1308 540h4a10 10 0 0 1 10 10v110h-14z" fill="#b5c9c5" /><Path d="M880 554h34v24h-34zM1268 554h34v24h-34z" fill="#0a2a30" /><Path d="M872 592h62v14h-62zM1260 592h62v14h-62z" fill="#ff6a55" /><Path d="M934 566c22 0 22 20 20 44s-8 36-20 34M1260 566c-22 0-22 20-20 44s8 36 20 34" fill="none" stroke="#0a2a30" strokeWidth="5" /></G>
        <Ellipse cx="1096" cy="716" rx="176" ry="13" fill="#061b20" opacity="0.65" />
        <Path d="M936 696c-8-34 2-50 40-56l38-6c30-34 56-46 104-46 50 0 78 14 104 48 30 4 42 16 40 58l-6 10H942z" fill="#e9f1ee" />
        <Path d="M936 696c-2-12-2-20 0-28h326c0 8 0 16-2 26l-4 10H942z" fill="#a9c2be" />
        <Path d="M1036 634c22-24 42-32 72-33v33zM1120 601c40 0 62 8 84 34h-84z" fill="#14474e" />
        <Path d="M938 660h22v12h-24z" fill="#ff6a55" /><Path d="M1238 656h24l1 14h-25z" fill="#fff0c4" />
        <G><Circle cx="1006" cy="700" r="28" fill="#071d22" /><Circle cx="1006" cy="700" r="13" fill="#9fb8b5" /><Circle cx="1196" cy="700" r="28" fill="#071d22" /><Circle cx="1196" cy="700" r="13" fill="#9fb8b5" /></G>
        <Path d="M642 560h12v110h-12zM718 560h12v110h-12z" fill="#7fa09f" />
        <Rect x="622" y="282" width="128" height="290" rx="12" fill="#f7faf7" />
        <Path d="M738 282h0a12 12 0 0 1 12 12v266a12 12 0 0 1-12 12z" fill="#b5c9c5" />
        <Path d="M622 294a12 12 0 0 1 12-12h104v52H622z" fill="#ff6a55" />
        <G textAnchor="middle"><SvgText x="680" y="314" fontSize="15" fontFamily={t.fonts[700]} fill="#06222a">Tanken</SvgText>
        <G fill="#24484d" fontSize="13" fontFamily={t.fonts[600]}><SvgText x="680" y="356">Diesel</SvgText><SvgText x="680" y="430">Super E5</SvgText><SvgText x="680" y="504">Super E10</SvgText></G>
        <G fill="#06222a" fontSize="30" fontFamily={t.fonts[800]}><SvgText x="680" y="388">{board("diesel")}</SvgText><SvgText x="680" y="462">{board("e5")}</SvgText><SvgText x="680" y="536">{board("e10")}</SvgText></G></G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  bottom: { position: "absolute", left: 0, bottom: 0 },
});
