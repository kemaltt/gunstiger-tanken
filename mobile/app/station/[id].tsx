import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Share2 } from 'lucide-react-native';
import MapView, { Marker } from 'react-native-maps';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';
import Attribution from '@/components/Attribution';
import Calculator from '@/components/Calculator';
import { FavoriteHeart } from '@/components/FavoriteHeart';
import PriceHistory from '@/components/PriceHistory';
import { Pin } from '@/components/PriceMap';
import ReportSheet from '@/components/ReportSheet';
import TargetPrice from '@/components/TargetPrice';
import { Button, Heading, IconButton, LinkButton, Price, Title, Txt } from '@/components/ui';
import Config from '@/constants/Config';
import { useFavorites } from '@/contexts/Favorites';
import { useSettings, useTheme } from '@/contexts/Settings';
import { reachedPrice } from '@/utils/Favorites';
import { formatAmount, formatPrice, formatTenth } from '@/utils/format';
import { FUEL_KEYS, FUELS, openRoute, type Station } from '@/utils/stations';

type StationDetail = Omit<Station, 'dist'> & {
  postCode: number;
  openingTimes: { text: string; start: string; end: string }[];
  overrides: string[];
  wholeDay: boolean;
};

/** Without the status bar. */
const MAP_HEIGHT = Config.HAS_MAPS ? 180 : 60;

const WEBSITE = 'https://tanken.kemaldev.com';

export default function StationDetailScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { fuel, liters, update } = useSettings();
  const { favorites } = useFavorites();
  const { id, dist } = useLocalSearchParams<{ id: string; dist?: string }>();
  const [station, setStation] = useState<StationDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [reporting, setReporting] = useState(false);
  const [pastMap, setPastMap] = useState(false);

  useEffect(() => {
    let active = true;
    setStation(null);
    setFailed(false);
    axios
      .get(`${Config.API_BASE_URL}/stations/${id}`)
      .then(({ data }) => {
        if (!data.ok) throw new Error(data.message);
        if (active) setStation(data.station);
      })
      .catch((error) => {
        console.error('Error fetching station detail:', error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [id, attempt]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!station) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', gap: 12, paddingHorizontal: 32, backgroundColor: theme.panel }}>
        {failed ? (
          <>
            <Txt size={19} weight={600} style={{ textAlign: 'center', marginBottom: 8 }}>{t('station_detail.unavailable')}</Txt>
            <Button title={t('common.retry')} onPress={() => setAttempt(attempt + 1)} />
            <Button title={t('common.back')} outline={theme.ink} onPress={goBack} />
          </>
        ) : (
          <ActivityIndicator size="large" color={theme.bestInk} accessibilityLabel={t('common.loading')} />
        )}
      </View>
    );
  }

  const price = station[fuel];
  const favorite = favorites.find((f) => f.id === station.id);
  const address = `${station.street.trim()} ${station.houseNumber}, ${station.postCode} ${station.place}`;
  const name = station.brand || station.name;

  const handleShare = () => {
    const prices = FUEL_KEYS.flatMap((key) =>
      station[key] === null ? [] : [`${FUELS[key]} ${formatPrice(station[key], i18n.language)} €`]
    );
    const language = i18n.language.split('-')[0];
    Share.share({
      message: [name, address, prices.join(', '), `${WEBSITE}/${language}?id=${station.id}`].filter(Boolean).join('\n'),
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.panel }}>
      <ScrollView
        style={{ flex: 1 }}
        bounces={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        scrollEventThrottle={16}
        onScroll={(e) => setPastMap(e.nativeEvent.contentOffset.y > MAP_HEIGHT)}
      >
        <View style={{ height: insets.top + MAP_HEIGHT, backgroundColor: theme.land }}>
          {Config.HAS_MAPS && (
            <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
              <MapView
                style={StyleSheet.absoluteFill}
                // The station lies below the middle, clear of the buttons.
                region={{ latitude: station.lat + 0.001, longitude: station.lng, latitudeDelta: 0.008, longitudeDelta: 0.008 }}
                userInterfaceStyle={theme.dark ? 'dark' : 'light'}
                showsPointsOfInterest={false}
                liteMode
              >
                <Marker
                  coordinate={{ latitude: station.lat, longitude: station.lng }}
                  anchor={{ x: 0.5, y: 1 }}
                  centerOffset={{ x: 0, y: -20 }}
                >
                  <Pin price={price} best selected={false} closed={!station.isOpen} />
                </Marker>
              </MapView>
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: insets.top + 4, marginHorizontal: 16 }}>
            <IconButton label={t('common.back')} onPress={goBack} style={[styles.shadow, { marginRight: 'auto' }]}>
              <ChevronLeft size={26} color={theme.ink} />
            </IconButton>
            <IconButton label={t('station_detail.share')} onPress={handleShare} style={styles.shadow}>
              <Share2 size={22} color={theme.ink} />
            </IconButton>
            <FavoriteHeart station={station} style={styles.shadow} />
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
          <Title>{name}</Title>
          <Txt color={theme.sub} style={{ marginTop: 6 }}>{address}</Txt>
          <Txt color={theme.sub} style={{ marginBottom: 14 }}>
            <Txt weight={700}>{t(station.isOpen ? 'common.open' : 'common.closed')}</Txt>
            {dist ? `, ${t('station_detail.away', { km: formatTenth(Number(dist), i18n.language) })}` : ''}
          </Txt>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            {FUEL_KEYS.map((key) => {
              const selected = key === fuel;
              const color = selected ? theme.selInk : theme.ink;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => update({ fuel: key })}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: theme.r, backgroundColor: selected ? theme.sel : theme.soft }}
                >
                  <Txt size={14} weight={600} color={color}>{FUELS[key]}</Txt>
                  <Price value={station[key]} size={25} color={color} />
                </Pressable>
              );
            })}
          </View>

          {price !== null && (
            <Calculator title={t('compare.costs', { liters, amount: formatAmount(price * liters, i18n.language) })} />
          )}

          {favorite && (
            <TargetPrice
              favorite={favorite}
              reached={
                reachedPrice(favorite, {
                  status: station.isOpen ? 'open' : 'closed',
                  diesel: station.diesel ?? undefined,
                  e5: station.e5 ?? undefined,
                  e10: station.e10 ?? undefined,
                }) !== null
              }
            />
          )}

          <PriceHistory stationId={station.id} current={station} />

          <Heading>{t('station_detail.opening_hours')}</Heading>
          {station.wholeDay ? (
            <Txt>{t('station_detail.whole_day')}</Txt>
          ) : station.openingTimes?.length > 0 ? (
            station.openingTimes.map((time, index) => (
              <View key={index} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.line }}>
                <Txt style={{ flex: 1 }}>{time.text}</Txt>
                <Txt weight={600}>{time.start.slice(0, 5)}–{time.end.slice(0, 5)}</Txt>
              </View>
            ))
          ) : (
            <Txt>{t('station_detail.no_hours')}</Txt>
          )}
          {station.overrides?.length > 0 && (
            <View style={{ marginTop: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: theme.r, backgroundColor: theme.soft }}>
              <Txt weight={700}>{t('station_detail.overrides')}</Txt>
              {station.overrides.map((override) => (
                <Txt key={override}>{override}</Txt>
              ))}
            </View>
          )}

          <View style={{ marginTop: 10 }}>
            <LinkButton title={t('station_detail.report_issue')} onPress={() => setReporting(true)} />
          </View>
          <Attribution />
        </View>
      </ScrollView>

      {/* Keeps the text from running behind the clock. */}
      {pastMap && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: theme.panel }} />
      )}

      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12), borderTopWidth: 1, borderTopColor: theme.line, backgroundColor: theme.panel }}>
        <Button title={t('station_detail.get_directions')} onPress={() => openRoute(station, t)} />
      </View>

      <ReportSheet stationId={station.id} visible={reporting} onClose={() => setReporting(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
});
