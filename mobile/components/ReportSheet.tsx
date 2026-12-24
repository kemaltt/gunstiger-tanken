import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';
import { Button, Field, IconButton, Txt } from '@/components/ui';
import Config from '@/constants/Config';
import { useTheme } from '@/contexts/Settings';

const REPORT_TYPES = [
  'wrongPriceDiesel',
  'wrongPriceE5',
  'wrongPriceE10',
  'wrongStatusOpen',
  'wrongStatusClosed',
] as const;

interface ReportSheetProps {
  stationId: string;
  visible: boolean;
  onClose: () => void;
}

/** Reports wrong data to TankerKoenig, which forwards it to the authority. */
export default function ReportSheet({ stationId, visible, onClose }: ReportSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<(typeof REPORT_TYPES)[number]>('wrongPriceDiesel');
  const [price, setPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isPriceReport = type.startsWith('wrongPrice');

  const handleSubmit = async () => {
    const correction = price.trim().replace(',', '.');
    if (isPriceReport && !/^\d\.\d{1,3}$/.test(correction)) {
      Alert.alert(t('common.error'), t('station_detail.report_invalid_price'));
      return;
    }
    setSubmitting(true);
    try {
      const response = await axios.post(`${Config.API_BASE_URL}/complaint`, {
        id: stationId,
        type,
        correction: isPriceReport ? correction : undefined,
      });
      if (!response.data.ok) throw new Error(response.data.message);
      Alert.alert(t('station_detail.report_success'), t('station_detail.report_success_desc'));
      setPrice('');
      onClose();
    } catch {
      Alert.alert(t('common.error'), t('station_detail.report_fail'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.55)' }}>
        <Pressable accessible={false} onPress={onClose} style={{ flex: 1, minHeight: insets.top + 20 }} />
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0, borderTopLeftRadius: theme.rcard, borderTopRightRadius: theme.rcard, backgroundColor: theme.panel }}
          contentContainerStyle={{ gap: 8, padding: 20, paddingBottom: insets.bottom + 16 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt accessibilityRole="header" size={24} weight={800}>{t('station_detail.report_issue')}</Txt>
            <IconButton label={t('common.close')} onPress={onClose} style={{ marginRight: -12 }}>
              <X size={24} color={theme.ink} />
            </IconButton>
          </View>
          <Txt color={theme.sub} style={{ marginBottom: 6 }}>{t('station_detail.report_desc')}</Txt>
          {REPORT_TYPES.map((key) => {
            const checked = key === type;
            return (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                onPress={() => setType(key)}
                style={{ minHeight: 46, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.r, backgroundColor: checked ? theme.sel : theme.soft }}
              >
                <Txt size={15} weight={600} color={checked ? theme.selInk : theme.ink}>{t(`station_detail.report_types.${key}`)}</Txt>
              </Pressable>
            );
          })}
          {isPriceReport && (
            <Field
              accessibilityLabel={t('station_detail.report_correct_price')}
              value={price}
              onChangeText={setPrice}
              placeholder={t('station_detail.report_correct_price')}
              keyboardType="decimal-pad"
            />
          )}
          <Button
            title={t(submitting ? 'common.loading' : 'station_detail.send_report')}
            disabled={submitting}
            onPress={handleSubmit}
            style={{ marginTop: 6 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
