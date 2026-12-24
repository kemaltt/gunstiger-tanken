import { useRef } from "react";
import {
  PanResponder,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TouchableOpacityProps,
  type ViewStyle,
} from "react-native";
import { useTranslation } from "react-i18next";
import { MAX_LITERS, MIN_LITERS, useSettings, useTheme } from "@/contexts/Settings";
import type { Weight } from "@/constants/themes";
import { formatPrice } from "@/utils/format";

interface TxtProps extends TextProps {
  size?: number;
  weight?: Weight;
  color?: string;
}

/** Text in the font of the theme. Its weights are separate font files, so fontWeight has no effect. */
export function Txt({ size = 16, weight = 400, color, style, ...props }: TxtProps) {
  const t = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[{ fontFamily: t.fonts[weight], fontSize: size, color: color ?? t.ink }, style]}
      {...props}
    />
  );
}

export function Title({ children }: { children: React.ReactNode }) {
  return (
    <Txt accessibilityRole="header" size={30} weight={800} style={{ letterSpacing: -0.8 }}>
      {children}
    </Txt>
  );
}

export function Heading({ children }: { children: React.ReactNode }) {
  return (
    <Txt accessibilityRole="header" size={19} weight={800} style={{ marginTop: 24, marginBottom: 6 }}>
      {children}
    </Txt>
  );
}

/** German pumps show the third decimal raised. */
export function Price({
  value,
  size,
  weight = 800,
  color,
}: {
  value: number | null;
  size: number;
  weight?: Weight;
  color?: string;
}) {
  const { i18n, t } = useTranslation();
  if (value === null) {
    return (
      <Txt size={size} weight={weight} color={color} accessibilityLabel={t("common.no_price")}>–</Txt>
    );
  }
  const text = formatPrice(value, i18n.language);
  return (
    <View accessible accessibilityLabel={`${text} €`} style={{ flexDirection: "row" }}>
      <Txt size={size} weight={weight} color={color} style={{ letterSpacing: -size * 0.02 }}>{text.slice(0, -1)}</Txt>
      <Txt size={size * 0.58} weight={weight} color={color} style={{ marginTop: size * 0.08 }}>{text.slice(-1)}</Txt>
    </View>
  );
}

interface ButtonProps extends Omit<TouchableOpacityProps, "style" | "children"> {
  title: string;
  /** "outline" takes the color of the surface it stands on. */
  outline?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, outline, disabled, style, ...props }: ButtonProps) {
  const t = useTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled}
      activeOpacity={0.8}
      style={[
        {
          minHeight: 52,
          paddingHorizontal: 18,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: t.r,
          opacity: disabled ? 0.6 : 1,
        },
        outline ? { borderWidth: 2, borderColor: outline } : { backgroundColor: t.accent },
        style,
      ]}
      {...props}
    >
      <Txt size={17} weight={700} color={outline ?? t.accentInk}>{title}</Txt>
    </TouchableOpacity>
  );
}

export function LinkButton({ title, ...props }: Omit<ButtonProps, "outline" | "style">) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      style={{ minHeight: 48, justifyContent: "center", alignSelf: "flex-start" }}
      {...props}
    >
      <Txt weight={700} style={{ textDecorationLine: "underline" }}>{title}</Txt>
    </TouchableOpacity>
  );
}

export function IconButton({
  label,
  style,
  ...props
}: Omit<PressableProps, "style"> & { label: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        {
          width: 48,
          height: 48,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: t.r,
          backgroundColor: t.panel,
        },
        style,
      ]}
      {...props}
    />
  );
}

export function Field({ style, ...props }: TextInputProps) {
  const t = useTheme();
  return (
    <TextInput
      placeholderTextColor={t.sub}
      selectionColor={t.bestInk}
      keyboardAppearance={t.dark ? "dark" : "light"}
      maxFontSizeMultiplier={1.3}
      style={[
        {
          height: 54,
          paddingHorizontal: 16,
          borderWidth: 2,
          borderColor: t.field,
          borderRadius: t.r,
          backgroundColor: t.panel,
          color: t.ink,
          fontFamily: t.fonts[600],
          fontSize: 17,
        },
        style,
      ]}
      {...props}
    />
  );
}

export function Segments<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", padding: 4, borderRadius: t.r, backgroundColor: t.soft }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              minHeight: 44,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: t.rs,
              backgroundColor: selected ? t.tabOn : "transparent",
            }}
          >
            <Txt size={15} weight={700} color={selected ? t.tabOnInk : t.tabInk} numberOfLines={1}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const STEP = 5;
const THUMB = 26;

export function LitersSlider({ track }: { track: string }) {
  const t = useTheme();
  const { t: translate } = useTranslation();
  const { liters, update } = useSettings();
  const width = useRef(0);
  const start = useRef(0);

  const set = (value: number) => {
    const next = Math.min(MAX_LITERS, Math.max(MIN_LITERS, Math.round(value / STEP) * STEP));
    if (next !== current.current) update({ liters: next });
  };
  const setAt = (x: number) =>
    set(MIN_LITERS + ((x - THUMB / 2) / Math.max(1, width.current - THUMB)) * (MAX_LITERS - MIN_LITERS));

  // The responder is created once and needs the latest values.
  const current = useRef(liters);
  current.current = liters;
  const move = useRef(setAt);
  move.current = setAt;
  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        start.current = e.nativeEvent.locationX;
        move.current(start.current);
      },
      onPanResponderMove: (_, gesture) => move.current(start.current + gesture.dx),
    })
  ).current;

  const share = (liters - MIN_LITERS) / (MAX_LITERS - MIN_LITERS);
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={translate("settings.liters_label")}
      accessibilityValue={{ text: translate("settings.liters_value", { count: liters }) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => set(liters + (e.nativeEvent.actionName === "increment" ? STEP : -STEP))}
      onLayout={(e) => {
        width.current = e.nativeEvent.layout.width;
      }}
      style={{ height: 44, justifyContent: "center" }}
      {...responder.panHandlers}
    >
      {/* Without pointer events, so that touches are always measured against the whole slider. */}
      <View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: track }}>
        <View style={{ height: 6, width: `${share * 100}%`, borderRadius: 3, backgroundColor: t.accent }} />
      </View>
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: THUMB }}>
        <View
          style={{
            marginLeft: `${share * 100}%`,
            width: THUMB,
            height: THUMB,
            borderRadius: THUMB / 2,
            borderWidth: 3,
            borderColor: "#ffffff",
            backgroundColor: t.accent,
          }}
        />
      </View>
    </View>
  );
}
