import { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { BellRing, LocateFixed, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Attribution from '@/components/Attribution';
import { MapScene, NIGHT_RATIO, NightScene, RoadScene } from '@/components/StartScenes';
import { Button, Field, IconButton, Price, Segments, Txt } from '@/components/ui';
import { useSettings, useTheme } from '@/contexts/Settings';
import { Favorites, fetchPrices, reachedPrice, type Fuel } from '@/utils/Favorites';
import { formatPrice } from '@/utils/format';
import { cheapestPrice, FUEL_KEYS, FUELS, fetchStations, locate, RADII, type Position } from '@/utils/stations';

interface Nearby {
  position: Position;
  prices: Record<Fuel, number | null>;
}

/** The cheapest prices nearby, but only if the position is already allowed. */
function useNearby(radius: number): Nearby | null {
  const [nearby, setNearby] = useState<Nearby | null>(null);

  // Also after coming back from a search, which may have asked for the permission.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const position = await locate(false);
        const found = position && (await fetchStations(position, radius));
        if (!active || !found) return;
        const prices = {
          diesel: cheapestPrice(found.stations, 'diesel'),
          e5: cheapestPrice(found.stations, 'e5'),
          e10: cheapestPrice(found.stations, 'e10'),
        };
        setNearby(FUEL_KEYS.some((fuel) => prices[fuel] !== null) ? { position, prices } : null);
      })().catch(() => {
        // Only an extra: the search works without it.
      });
      return () => {
        active = false;
      };
    }, [radius])
  );

  return nearby;
}

/** Favorites whose target price is reached. */
function useReachedTargets() {
  const { t, i18n } = useTranslation();
  const [lines, setLines] = useState<string[]>([]);

  // Checked only when the app opens: TankerKoenig does not allow background polling.
  useEffect(() => {
    const checkTargets = async () => {
      const targeted = (await Favorites.getAll()).filter((f) => f.target);
      if (targeted.length === 0) return;
      const prices = await fetchPrices(targeted.map((f) => f.id));
      setLines(
        targeted.flatMap((f) => {
          const price = reachedPrice(f, prices[f.id]);
          return price
            ? [`${f.brand || f.name}: ${FUELS[f.target!.fuel]} ${formatPrice(price, i18n.language)} €`]
            : [];
        })
      );
    };
    checkTargets().catch((error) => console.error('Target check failed:', error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { title: t('target.reached'), lines, close: () => setLines([]) };
}

function Scene({ prices }: { prices?: Nearby['prices'] }) {
  const { t } = useTranslation();
  const { theme } = useSettings();
  const insets = useSafeAreaInsets();
  const top = insets.top + 14;

  const title = (color: string, sub: string, size: number) => (
    <>
      <Txt accessibilityRole="header" size={size} weight={800} color={color} style={{ lineHeight: size * 1.05, letterSpacing: -1 }}>
        {t('home.title')}
      </Txt>
      <Txt size={17} weight={theme === 'autobahn' ? 600 : 400} color={sub} style={{ marginTop: 8 }}>
        {t('home.subtitle')}
      </Txt>
    </>
  );

  if (theme === 'autobahn') {
    return (
      <>
        <RoadScene />
        <View style={[styles.post, { top: top + 40, left: 58 }]} />
        <View style={[styles.post, { top: top + 40, right: 58 }]} />
        <View style={{ marginTop: top, marginHorizontal: 20, padding: 6, borderRadius: 18, backgroundColor: '#0b4ea2' }}>
          <View style={{ paddingHorizontal: 18, paddingVertical: 16, borderWidth: 3, borderColor: '#ffffff', borderRadius: 13 }}>
            {title('#ffffff', '#ffffff', 37)}
          </View>
        </View>
      </>
    );
  }
  if (theme === 'nacht') {
    return (
      <>
        <NightScene prices={prices} />
        <View style={{ marginTop: top, marginHorizontal: 24 }}>{title('#ffffff', '#ffffff', 38)}</View>
      </>
    );
  }
  return (
    <>
      <MapScene />
      <View style={[styles.card, { marginTop: top }]}>{title('#1b1a1f', '#57535f', 37)}</View>
      <View style={styles.dot} />
    </>
  );
}

export default function HomeScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { theme: themeName, fuel, update } = useSettings();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // At night the title stands above the drawing.
  const sceneHeight = Math.max(260, height * 0.38, themeName === 'nacht' ? insets.top + 78 + width / NIGHT_RATIO : 0);
  const [place, setPlace] = useState('');
  const [radius, setRadius] = useState(5);
  const [locating, setLocating] = useState(false);
  const nearby = useNearby(radius);
  const reached = useReachedTargets();

  const open = (params: { location: string } | { lat: string; lng: string }) =>
    router.push({ pathname: '/two', params: { location: '', lat: '', lng: '', ...params, rad: String(radius) } });
  const openAt = ({ lat, lng }: Position) => open({ lat: String(lat), lng: String(lng) });

  const handleLocate = async () => {
    setLocating(true);
    try {
      const position = await locate(true);
      if (position) openAt(position);
      else Alert.alert(t('common.permission_denied'), t('common.permission_denied_desc'));
    } catch {
      Alert.alert(t('common.location_error'), t('common.location_error_desc'));
    } finally {
      setLocating(false);
    }
  };

  // Without a place, "find prices" searches around the current position.
  const handleSearch = () => (place.trim() ? open({ location: place.trim() }) : handleLocate());

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.panel }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} bounces={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexGrow: 1, minHeight: sceneHeight, overflow: 'hidden', backgroundColor: theme.land }}>
          <Scene prices={nearby?.prices} />
          <View style={{ height: 20 }} />
        </View>

        <View
          style={{
            marginTop: -20,
            paddingHorizontal: 20,
            paddingTop: 20,
            gap: 12,
            borderTopLeftRadius: theme.rcard,
            borderTopRightRadius: theme.rcard,
            backgroundColor: theme.panel,
          }}
        >
          {reached.lines.length > 0 && (
            <View accessibilityLiveRegion="polite" style={[styles.reached, { borderRadius: theme.r, backgroundColor: theme.sel }]}>
              <BellRing size={20} color={theme.selInk} />
              <View style={{ flex: 1 }}>
                <Txt weight={700} color={theme.selInk}>{reached.title}</Txt>
                {reached.lines.map((line) => (
                  <Txt key={line} size={15} color={theme.selInk}>{line}</Txt>
                ))}
              </View>
              <IconButton label={t('common.close')} onPress={reached.close} style={{ width: 44, height: 44, backgroundColor: 'transparent' }}>
                <X size={22} color={theme.selInk} />
              </IconButton>
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Field
              accessibilityLabel={t('home.location_placeholder')}
              placeholder={t('home.location_placeholder')}
              value={place}
              onChangeText={setPlace}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              autoCorrect={false}
              maxLength={200}
              style={{ flex: 1 }}
            />
            <IconButton
              label={t('results.my_location')}
              disabled={locating}
              onPress={handleLocate}
              style={{ width: 54, height: 54, backgroundColor: theme.soft, opacity: locating ? 0.5 : 1 }}
            >
              <LocateFixed size={24} color={theme.ink} />
            </IconButton>
          </View>
          <Segments
            options={FUEL_KEYS.map((key) => ({ value: key, label: FUELS[key] }))}
            value={fuel}
            onChange={(next) => update({ fuel: next })}
          />
          <View>
            <Txt size={15} weight={600} color={theme.sub} style={{ marginBottom: 6 }}>{t('home.search_radius')}</Txt>
            <Segments options={RADII.map((km) => ({ value: km, label: `${km} km` }))} value={radius} onChange={setRadius} />
          </View>
          <Button title={t(locating ? 'common.loading' : 'home.find_prices')} disabled={locating} onPress={handleSearch} />

          {nearby && (
            <View>
              <Txt size={15} weight={700} style={{ marginBottom: 6 }}>{t('home.nearby')}</Txt>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {FUEL_KEYS.map((key) => (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    onPress={() => {
                      update({ fuel: key });
                      openAt(nearby.position);
                    }}
                    style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: theme.r, backgroundColor: theme.soft }}
                  >
                    <Txt size={14} weight={600}>{FUELS[key]}</Txt>
                    <Price value={nearby.prices[key]} size={23} />
                  </Pressable>
                ))}
              </View>
            </View>
          )}
          <Attribution margin={0} />
          <View />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  post: { position: 'absolute', bottom: 0, width: 12, backgroundColor: '#b4bec8' },
  card: {
    marginHorizontal: 20,
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    shadowColor: '#1b1a1f',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  dot: {
    position: 'absolute',
    left: '50%',
    bottom: 62,
    width: 24,
    height: 24,
    marginLeft: -12,
    borderWidth: 4,
    borderColor: '#ffffff',
    borderRadius: 12,
    backgroundColor: '#1c62d6',
  },
  reached: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingLeft: 16, paddingRight: 6 },
});
