import React, { useEffect, useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Favorites, Fuel, Target } from '@/utils/Favorites';

const FUELS: Fuel[] = ['diesel', 'e5', 'e10'];

export default function TargetPrice({ stationId }: { stationId: string }) {
  const { t } = useTranslation();
  const [target, setTarget] = useState<Target>();
  const [fuel, setFuel] = useState<Fuel>('diesel');
  const [price, setPrice] = useState('');

  useEffect(() => {
    Favorites.getAll().then((favorites) => {
      const saved = favorites.find((f) => f.id === stationId)?.target;
      if (!saved) return;
      setTarget(saved);
      setFuel(saved.fuel);
      setPrice(saved.price.toFixed(3));
    });
  }, [stationId]);

  const save = async (next: Target | undefined) => {
    try {
      await Favorites.setTarget(stationId, next);
      setTarget(next);
      if (!next) setPrice('');
    } catch {
      Alert.alert(t('common.error'), t('target.failed'));
    }
  };

  const handleSave = () => {
    const text = price.trim().replace(',', '.');
    const value = Number(text);
    if (!/^\d(\.\d{1,3})?$/.test(text) || value < 0.5) {
      Alert.alert(t('common.error'), t('target.invalid'));
      return;
    }
    save({ fuel, price: value });
  };

  return (
    <View className="mt-8 bg-white/5 p-5 rounded-3xl border border-white/5">
      <Text className="text-gray-400 text-sm font-bold uppercase mb-1 tracking-widest">{t('target.label')}</Text>
      <Text className="text-gray-500 text-xs mb-4">
        {target ? `${t(`target.fuels.${target.fuel}`)} ≤ ${target.price.toFixed(3)}€` : t('target.hint')}
      </Text>
      <View className="flex-row gap-2 mb-3">
        {FUELS.map((key) => (
          <TouchableOpacity
            key={key}
            onPress={() => setFuel(key)}
            className={`flex-1 py-2 items-center rounded-xl border ${fuel === key ? 'bg-blue-600 border-blue-500' : 'bg-white/5 border-white/5'}`}
          >
            <Text className="text-white text-xs font-medium">{t(`target.fuels.${key}`)}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View className="flex-row gap-2">
        <TextInput
          value={price}
          onChangeText={setPrice}
          placeholder="1,599"
          placeholderTextColor="#6b7280"
          keyboardType="decimal-pad"
          className="flex-1 p-3 rounded-xl border border-white/10 bg-white/5 text-white"
        />
        <TouchableOpacity onPress={handleSave} className="bg-blue-600 px-5 justify-center rounded-xl">
          <Text className="text-white font-bold">{t('target.save')}</Text>
        </TouchableOpacity>
        {target && (
          <TouchableOpacity onPress={() => save(undefined)} className="px-3 justify-center">
            <Text className="text-red-400 font-bold">{t('target.remove')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
