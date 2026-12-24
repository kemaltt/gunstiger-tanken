import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { List, Map as MapIcon, Search } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Attribution from '@/components/Attribution';
import Calculator from '@/components/Calculator';
import PriceMap from '@/components/PriceMap';
import StationCard from '@/components/StationCard';
import StationRow from '@/components/StationRow';
import { Button, IconButton, Segments, Title, Txt } from '@/components/ui';
import Config from '@/constants/Config';
import { useSettings, useTheme } from '@/contexts/Settings';
import { formatAmount, formatPrice, formatTenth } from '@/utils/format';
import { averagePrice, cheapestPrice, FUEL_KEYS, FUELS, fetchStations, locate, type Position, type Station } from '@/utils/stations';

type Result =
  | { state: 'loading' }
  // Nothing searched yet and no permission for the position.
  | { state: 'no_place' }
  | { state: 'not_found' }
  | { state: 'failed' }
  | { state: 'ok'; stations: Station[]; center: Position };

const MESSAGES = {
  no_place: 'results.choose_place',
  not_found: 'results.not_found',
  failed: 'station_detail.unavailable',
};

const SHADOW = { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 };

export default function ResultsScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { fuel, liters, update } = useSettings();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ location?: string; lat?: string; lng?: string; rad?: string }>();
  const [result, setResult] = useState<Result>({ state: 'loading' });
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<'map' | 'list'>(Config.HAS_MAPS ? 'map' : 'list');
  const [sort, setSort] = useState<'price' | 'dist'>('price');
  const [picked, setPicked] = useState<string>();
  const [cardHeight, setCardHeight] = useState(210);
  const radius = Number(params.rad) || 5;

  const load = useCallback(async (): Promise<Result> => {
    try {
      const where = params.location
        ? { location: params.location }
        : params.lat && params.lng
          ? { lat: Number(params.lat), lng: Number(params.lng) }
          : await locate(true);
      if (!where) return { state: 'no_place' };
      const found = await fetchStations(where, radius);
      return found ? { state: 'ok', ...found } : { state: 'not_found' };
    } catch (error) {
      console.error('Error fetching stations:', error);
      return { state: 'failed' };
    }
  }, [params.location, params.lat, params.lng, radius]);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setResult({ state: 'loading' });
    setPicked(undefined);
    load().then((next) => active && setResult(next));
    return () => {
      active = false;
    };
  }, [load, attempt]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setResult(await load());
    setRefreshing(false);
  };

  const found = result.state === 'ok' ? result.stations : undefined;
  // Open stations first.
  const stations = useMemo(
    () =>
      [...(found ?? [])].sort(
        (a, b) =>
          Number(b.isOpen) - Number(a.isOpen) ||
          (sort === 'price' ? (a[fuel] ?? Infinity) - (b[fuel] ?? Infinity) || 0 : 0) ||
          a.dist - b.dist
      ),
    [found, fuel, sort]
  );

  const fuels = (
    <Segments
      options={FUEL_KEYS.map((key) => ({ value: key, label: FUELS[key] }))}
      value={fuel}
      onChange={(next) => update({ fuel: next })}
    />
  );

  if (result.state === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: theme.panel }}>
        <ActivityIndicator size="large" color={theme.bestInk} />
        <Txt color={theme.sub}>{t('results.searching')}</Txt>
      </View>
    );
  }

  if (result.state !== 'ok') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', gap: 12, paddingHorizontal: 32, backgroundColor: theme.panel }}>
        <Txt size={19} weight={600} style={{ textAlign: 'center', marginBottom: 8 }}>{t(MESSAGES[result.state])}</Txt>
        {result.state === 'failed' && <Button title={t('common.retry')} onPress={() => setAttempt(attempt + 1)} />}
        <Button
          title={t('results.search')}
          outline={result.state === 'failed' ? theme.ink : undefined}
          onPress={() => router.navigate('/')}
        />
      </View>
    );
  }

  const { center } = result;
  const cheapest = cheapestPrice(stations, fuel);
  const average = averagePrice(stations, fuel);

  if (view === 'map') {
    const selected = stations.find((s) => s.id === picked) ?? stations[0];
    const top = insets.top + 8;
    return (
      <View style={{ flex: 1, backgroundColor: theme.land }}>
        <PriceMap
          stations={stations}
          center={center}
          cheapest={cheapest}
          selectedId={selected?.id}
          onSelect={setPicked}
          padding={{ top: top + 112, bottom: selected ? cardHeight + 20 : 12 }}
        />
        <View style={{ position: 'absolute', top, left: 16, right: 16, gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('results.search')}
              onPress={() => router.navigate('/')}
              style={[
                { flex: 1, height: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: theme.r, backgroundColor: theme.panel },
                SHADOW,
              ]}
            >
              <Search size={20} color={theme.ink} />
              <Txt weight={700} numberOfLines={1} style={{ flexShrink: 1 }}>{params.location || t('results.my_location')}, {radius} km</Txt>
            </Pressable>
            <IconButton label={t('results.show_list')} onPress={() => setView('list')} style={SHADOW}>
              <List size={24} color={theme.ink} />
            </IconButton>
          </View>
          <View style={[{ borderRadius: theme.r, backgroundColor: theme.soft }, SHADOW]}>{fuels}</View>
        </View>
        <View
          onLayout={(e) => setCardHeight(e.nativeEvent.layout.height)}
          style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }}
        >
          {selected ? (
            <StationCard station={selected} />
          ) : (
            <View style={{ padding: 20, borderRadius: theme.rcard, backgroundColor: theme.panel }}>
              <Txt>{t('results.no_stations')}</Txt>
            </View>
          )}
        </View>
      </View>
    );
  }

  const amount = (value: number) => formatAmount(value, i18n.language);
  const price = (value: number) => formatPrice(value, i18n.language);
  const savings = cheapest !== null && average !== null ? (average - cheapest) * liters : 0;

  const note = (station: Station): { note: string; noteColor?: string } => {
    const value = station[fuel];
    if (!station.isOpen) return { note: t('common.closed') };
    if (value === null || average === null) return { note: t('common.open') };
    const cents = Math.round((value - average) * 1000) / 10;
    if (Math.abs(cents) < 0.5) return { note: t('compare.average') };
    const text = t(cents < 0 ? 'compare.below' : 'compare.above', { cents: formatTenth(Math.abs(cents), i18n.language) });
    return cents < 0 ? { note: `▼ ${text}`, noteColor: theme.good } : { note: `▲ ${text}` };
  };

  const sortButton = (key: typeof sort, label: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: sort === key }}
      onPress={() => setSort(key)}
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 9 }}
    >
      <Txt weight={700} style={{ textDecorationLine: sort === key ? 'underline' : 'none' }}>{label}</Txt>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.panel }}>
      <FlatList
        data={stations}
        extraData={[theme, fuel, i18n.language]}
        keyExtractor={(station) => station.id}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 8, paddingHorizontal: 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.bestInk} />
        }
        ListHeaderComponent={
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Title>{t('results.found', { count: stations.length })}</Title>
              {Config.HAS_MAPS && (
                <IconButton label={t('results.show_map')} onPress={() => setView('map')} style={{ backgroundColor: theme.soft }}>
                  <MapIcon size={24} color={theme.ink} />
                </IconButton>
              )}
            </View>
            {fuels}
            {cheapest !== null && (
              <Calculator
                title={
                  savings >= 0.1
                    ? t('compare.savings', { liters, amount: amount(savings) })
                    : t('compare.cost_from', { liters, amount: amount(cheapest * liters) })
                }
                note={
                  average !== null
                    ? t('compare.summary', { average: price(average), cheapest: price(cheapest) })
                    : t('compare.cheapest', { fuel: FUELS[fuel], price: price(cheapest) })
                }
              />
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Txt color={theme.sub}>{t('results.sorted')}</Txt>
              {sortButton('price', t('results.price'))}
              {sortButton('dist', t('results.distance'))}
            </View>
          </>
        }
        renderItem={({ item }) => (
          <StationRow
            station={item}
            subtitle={`${formatTenth(item.dist, i18n.language)} km, ${item.street} ${item.houseNumber}`}
            price={item[fuel]}
            best={item.isOpen && item[fuel] !== null && item[fuel] === cheapest}
            {...note(item)}
            onPress={() => router.push({ pathname: '/station/[id]', params: { id: item.id, dist: item.dist } })}
          />
        )}
        ListEmptyComponent={<Txt size={17} color={theme.sub} style={{ paddingVertical: 48, textAlign: 'center' }}>{t('results.no_stations')}</Txt>}
        ListFooterComponent={<Attribution />}
      />
    </View>
  );
}
