import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Attribution from '@/components/Attribution';
import { LitersSlider, Segments, Title, Txt } from '@/components/ui';
import { THEMES, themes, type ThemeName } from '@/constants/themes';
import { useSettings, useTheme } from '@/contexts/Settings';
import { FUEL_KEYS, FUELS } from '@/utils/stations';

const LANGUAGES = ['de', 'en', 'tr'];

function ThemePreview({ name }: { name: ThemeName }) {
  const t = themes[name];
  return (
    <View style={{ width: 92, height: 60, overflow: 'hidden', borderRadius: 8, backgroundColor: t.land }}>
      <View style={{ height: 14, backgroundColor: t.head }} />
      <View style={{ position: 'absolute', top: 14, bottom: 0, left: 0, width: 32, backgroundColor: t.panel }} />
      <View style={{ position: 'absolute', top: 38, left: 32, right: 0, height: 6, backgroundColor: t.main }} />
      <View style={{ position: 'absolute', top: 22, left: 50, width: 26, height: 14, borderRadius: 4, backgroundColor: t.best }} />
    </View>
  );
}

export default function SettingsScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { theme: selected, fuel, liters, update } = useSettings();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.panel }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 16, paddingHorizontal: 20 }}
      >
        <Title>{t('settings.title')}</Title>

        <Txt weight={700} style={{ marginTop: 18, marginBottom: 8 }}>{t('settings.design')}</Txt>
        <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
          {THEMES.map((name) => {
            const checked = name === selected;
            return (
              <Pressable
                key={name}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                onPress={() => update({ theme: name })}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  padding: 10,
                  paddingRight: 14,
                  borderWidth: 3,
                  borderColor: checked ? theme.accent : 'transparent',
                  borderRadius: theme.r,
                  backgroundColor: theme.soft,
                }}
              >
                <ThemePreview name={name} />
                <View style={{ flex: 1 }}>
                  <Txt weight={800}>{t(`settings.themes.${name}`)}</Txt>
                  <Txt size={14} color={theme.sub}>{t(`settings.info.${name}`)}</Txt>
                </View>
                <View style={{ width: 22, height: 22, padding: 4, borderWidth: 2, borderColor: checked ? theme.accent : theme.sub, borderRadius: 11 }}>
                  {checked && <View style={{ flex: 1, borderRadius: 7, backgroundColor: theme.accent }} />}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Txt weight={700} style={{ marginTop: 20, marginBottom: 8 }}>{t('settings.fuel')}</Txt>
        <Segments
          options={FUEL_KEYS.map((key) => ({ value: key, label: FUELS[key] }))}
          value={fuel}
          onChange={(next) => update({ fuel: next })}
        />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 }}>
          <Txt weight={700}>{t('settings.liters')}</Txt>
          <Txt weight={700}>{t('settings.liters_value', { count: liters })}</Txt>
        </View>
        <LitersSlider track={theme.line} />

        <Txt weight={700} style={{ marginVertical: 8 }}>{t('settings.language')}</Txt>
        <Segments
          options={LANGUAGES.map((key) => ({ value: key, label: key.toUpperCase() }))}
          value={i18n.language.split('-')[0]}
          onChange={(next) => i18n.changeLanguage(next)}
        />
        <Attribution />
      </ScrollView>
    </View>
  );
}
