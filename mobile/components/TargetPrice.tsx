import { useState } from 'react';
import { Alert, Keyboard, View } from 'react-native';
import { Bell, BellRing } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Button, Field, Heading, LinkButton, Segments, Txt } from '@/components/ui';
import { useFavorites } from '@/contexts/Favorites';
import { useSettings, useTheme } from '@/contexts/Settings';
import type { FavoriteStation, Fuel, Target } from '@/utils/Favorites';
import { formatPrice } from '@/utils/format';
import { FUEL_KEYS, FUELS } from '@/utils/stations';

export default function TargetPrice({ favorite, reached }: { favorite: FavoriteStation; reached: boolean }) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const settings = useSettings();
  const { setTarget } = useFavorites();
  const { target } = favorite;
  const [fuel, setFuel] = useState<Fuel>(target?.fuel ?? settings.fuel);
  const [price, setPrice] = useState(target ? formatPrice(target.price, i18n.language) : '');

  const save = async (next: Target | undefined) => {
    try {
      await setTarget(favorite.id, next);
      Keyboard.dismiss();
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

  const Icon = reached ? BellRing : Bell;
  const color = reached ? theme.good : theme.ink;

  return (
    <View>
      <Heading>{t('target.label')}</Heading>
      <Txt size={15} color={theme.sub} style={{ marginBottom: 8 }}>{t('target.hint')}</Txt>
      {target && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Icon size={18} color={color} />
          <Txt weight={700} color={color}>
            {t(reached ? 'target.reached' : 'target.label')}: {FUELS[target.fuel]} ≤ {formatPrice(target.price, i18n.language)} €
          </Txt>
        </View>
      )}
      <Segments options={FUEL_KEYS.map((key) => ({ value: key, label: FUELS[key] }))} value={fuel} onChange={setFuel} />
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        <Field
          accessibilityLabel={t('target.label')}
          value={price}
          onChangeText={setPrice}
          placeholder={formatPrice(1.599, i18n.language)}
          keyboardType="decimal-pad"
          style={{ flex: 1 }}
        />
        <Button title={t('target.save')} onPress={handleSave} />
      </View>
      {target && <LinkButton title={t('target.remove')} onPress={() => save(undefined)} />}
    </View>
  );
}
