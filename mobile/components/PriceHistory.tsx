import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import Config from '@/constants/Config';
import { Fuel } from '@/utils/Favorites';

const FUELS: Fuel[] = ['diesel', 'e5', 'e10'];

type Period = { from: number; to: number } & Record<Fuel, number | null>;

/** Lowest and highest price of the last 7 days per fuel. */
export default function PriceHistory({ stationId }: { stationId: string }) {
  const { t } = useTranslation();
  const [history, setHistory] = useState<Period[]>([]);

  useEffect(() => {
    axios
      .get(`${Config.API_BASE_URL}/stations/${stationId}/history`)
      .then((response) => setHistory(response.data.history ?? []))
      .catch(() => setHistory([]));
  }, [stationId]);

  const rows = FUELS.flatMap((fuel) => {
    const prices = history.flatMap((period) => (period[fuel] ? [period[fuel]] : []));
    return prices.length > 0
      ? [{ fuel, low: Math.min(...prices), high: Math.max(...prices) }]
      : [];
  });
  if (rows.length === 0) return null;

  return (
    <View className="mt-8 bg-white/5 p-5 rounded-3xl border border-white/5">
      <Text className="text-gray-400 text-sm font-bold uppercase mb-4 tracking-widest">{t('history.title')}</Text>
      {rows.map(({ fuel, low, high }) => (
        <View key={fuel} className="flex-row justify-between mb-2">
          <Text className="text-white font-medium">{t(`target.fuels.${fuel}`)}</Text>
          <Text className="text-gray-300">{low.toFixed(3)}€ – {high.toFixed(3)}€</Text>
        </View>
      ))}
      <Text className="text-gray-500 text-xs mt-2">{t('history.note')}</Text>
    </View>
  );
}
