import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { Heading, Txt } from '@/components/ui';
import Config from '@/constants/Config';
import { useTheme } from '@/contexts/Settings';
import type { Fuel } from '@/utils/Favorites';
import { formatPrice } from '@/utils/format';
import { FUEL_KEYS, FUELS } from '@/utils/stations';

type Period = { from: number; to: number } & Record<Fuel, number | null>;

/** Lowest and highest price of the last 7 days per fuel, and where the current one lies. */
export default function PriceHistory({ stationId, current }: { stationId: string; current: Record<Fuel, number | null> }) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const [history, setHistory] = useState<Period[]>([]);

  useEffect(() => {
    axios
      .get(`${Config.API_BASE_URL}/stations/${stationId}/history`)
      .then((response) => setHistory(response.data.history ?? []))
      .catch(() => setHistory([]));
  }, [stationId]);

  const rows = FUEL_KEYS.flatMap((fuel) => {
    const now = current[fuel];
    const recorded = history.flatMap((period) => (period[fuel] ? [period[fuel]] : []));
    if (recorded.length === 0) return [];
    // The current price may be newer than the last recorded one.
    const prices = now === null ? recorded : [...recorded, now];
    return [{ fuel, now, low: Math.min(...prices), high: Math.max(...prices) }];
  });
  if (rows.length === 0) return null;

  const price = (value: number) => formatPrice(value, i18n.language);
  const range = (low: number, high: number) => (low === high ? price(low) : `${price(low)} – ${price(high)}`);

  return (
    <View>
      <Heading>{t('history.title')}</Heading>
      {rows.map(({ fuel, now, low, high }) => (
        <View
          key={fuel}
          accessible
          accessibilityLabel={`${FUELS[fuel]}: ${range(low, high)} €${now === null ? '' : `, ${t('history.now', { price: price(now) })}`}`}
          style={{ paddingVertical: 9 }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt>{FUELS[fuel]}</Txt>
            <Txt weight={700}>{range(low, high)} €</Txt>
          </View>
          <View style={{ height: 6, marginTop: 12, marginBottom: 6, marginHorizontal: 8, borderRadius: 3, backgroundColor: theme.soft }}>
            {now !== null && (
              <View
                style={{
                  position: 'absolute',
                  top: -5,
                  left: `${high > low ? ((now - low) / (high - low)) * 100 : 50}%`,
                  width: 16,
                  height: 16,
                  marginLeft: -8,
                  borderWidth: 3,
                  borderColor: theme.panel,
                  borderRadius: 8,
                  backgroundColor: theme.bestInk,
                }}
              />
            )}
          </View>
        </View>
      ))}
      <Txt size={13} color={theme.sub} style={{ marginTop: 4 }}>{t('history.note')}</Txt>
    </View>
  );
}
