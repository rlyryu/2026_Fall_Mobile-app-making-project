import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MonthReport } from '@/components/report/month-report';
import { Size } from '@/constants/theme';
import { useCsvExport } from '@/hooks/use-csv-export';
import { useLogicalToday } from '@/hooks/use-logical-today';
import { getMonthOf, type ISOMonth } from '@/lib/date';

/** Month tab: no title bar. The monthly report (the week view lives on Home). */
export default function ReportScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const today = useLogicalToday();
  const currentMonth = getMonthOf(today);
  const [month, setMonth] = useState<ISOMonth>(currentMonth);
  const { exportMonthReport } = useCsvExport();

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background, paddingTop: insets.top }]}>
      <MonthReport
        month={month}
        currentMonth={currentMonth}
        today={today}
        onChangeMonth={setMonth}
        action={
          <IconButton
            icon="export-variant"
            accessibilityLabel={t('report.shareMonth')}
            onPress={() => void exportMonthReport(month)}
            style={styles.share}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  share: { width: Size.touch, height: Size.touch, margin: 0 },
});
