import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Bell, BellRing } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Attribution from '@/components/Attribution';
import StationRow from '@/components/StationRow';
import { Button, Segments, Title, Txt } from '@/components/ui';
import { useFavorites } from '@/contexts/Favorites';
import { useSettings, useTheme } from '@/contexts/Settings';
import { fetchPrices, reachedPrice, type FavoriteStation, type StationPrices } from '@/utils/Favorites';
import { formatPrice } from '@/utils/format';
import { FUEL_KEYS, FUELS } from '@/utils/stations';

export default function FavoritesScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { fuel, update } = useSettings();
  const { favorites, loaded } = useFavorites();
  const [prices, setPrices] = useState<Record<string, StationPrices>>({});
  const [refreshing, setRefreshing] = useState(false);

  const ids = favorites.map((f) => f.id).sort().join();
  const loadPrices = useCallback(async () => {
    if (!ids) return;
    try {
      setPrices(await fetchPrices(ids.split(',')));
    } catch (error) {
      console.error('Failed to update prices:', error);
    }
  }, [ids]);

  useFocusEffect(
    useCallback(() => {
      loadPrices();
    }, [loadPrices])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPrices();
    setRefreshing(false);
  };

  const status = (station: FavoriteStation) => {
    const current = prices[station.id]?.status;
    if (current === 'no prices') return t('common.no_price');
    return t((current ? current === 'open' : station.isOpen) ? 'common.open' : 'common.closed');
  };

  const openStation = (id: string) => router.push({ pathname: '/station/[id]', params: { id } });

  const renderFavorite = ({ item }: { item: FavoriteStation }) => {
    const reached = reachedPrice(item, prices[item.id]) !== null;
    const Icon = reached ? BellRing : Bell;
    const color = reached ? theme.good : theme.sub;
    return (
      <StationRow
        station={item}
        subtitle={`${item.street.trim()}, ${item.place}`}
        price={prices[item.id]?.[fuel] || null}
        note={status(item)}
        onPress={() => openStation(item.id)}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => openStation(item.id)}
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -6 }}
        >
          <Icon size={18} color={color} />
          <Txt size={15} weight={700} color={color}>
            {item.target
              ? `${t(reached ? 'target.reached' : 'target.label')}: ${FUELS[item.target.fuel]} ≤ ${formatPrice(item.target.price, i18n.language)} €`
              : t('target.set')}
          </Txt>
        </Pressable>
      </StationRow>
    );
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.panel }}>
      <FlatList
        data={favorites}
        extraData={[theme, fuel, prices, i18n.language]}
        keyExtractor={(item) => item.id}
        renderItem={renderFavorite}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingTop: 16, paddingHorizontal: 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.bestInk} />
        }
        ListHeaderComponent={
          <View style={{ marginBottom: 6 }}>
            <Title>{t('favorites.title')}</Title>
            <Txt color={theme.sub} style={{ marginTop: 6, marginBottom: 14 }}>{t('favorites.subtitle')}</Txt>
            {favorites.length > 0 && (
              <Segments
                options={FUEL_KEYS.map((key) => ({ value: key, label: FUELS[key] }))}
                value={fuel}
                onChange={(next) => update({ fuel: next })}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          loaded ? (
            <View style={{ paddingVertical: 60, paddingHorizontal: 16 }}>
              <Txt size={21} weight={800} style={{ textAlign: 'center' }}>{t('favorites.no_favorites')}</Txt>
              <Txt color={theme.sub} style={{ textAlign: 'center', marginTop: 8, marginBottom: 22 }}>{t('favorites.no_favorites_desc')}</Txt>
              <Button title={t('favorites.explore')} onPress={() => router.navigate('/two')} />
            </View>
          ) : null
        }
        ListFooterComponent={favorites.length > 0 ? <Attribution /> : null}
      />
    </View>
  );
}
