import { router, Stack } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Txt } from '@/components/ui';
import { useTheme } from '@/contexts/Settings';

export default function NotFoundScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 20, paddingHorizontal: 32, backgroundColor: theme.panel }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Txt size={21} weight={800} style={{ textAlign: 'center' }}>{t('common.page_missing')}</Txt>
      <Button title={t('common.go_home')} onPress={() => router.replace('/')} />
    </View>
  );
}
