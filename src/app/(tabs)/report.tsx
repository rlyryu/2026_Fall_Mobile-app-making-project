import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MonoSegmented } from '@/components/common/mono-segmented';
import { MonthReport } from '@/components/report/month-report';
import { WeekReport } from '@/components/report/week-report';
import { Size, Spacing } from '@/constants/theme';
import { useCsvExport } from '@/hooks/use-csv-export';
import { useLogicalToday } from '@/hooks/use-logical-today';
import { getMonthOf, type ISOMonth } from '@/lib/date';
import type { ISODate } from '@/lib/types';

type ViewMode = 'month' | 'week';

/**
 * Month tab: no title bar. Period navigation, then Monthly/Weekly switch + share, then the
 * report. Each view keeps its own period while switching.
 */
export default function ReportScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const today = useLogicalToday();
  const currentMonth = getMonthOf(today);

  const [mode, setMode] = useState<ViewMode>('month');
  const [month, setMonth] = useState<ISOMonth>(currentMonth);
  const [weekAnchor, setWeekAnchor] = useState<ISODate>(today);

  // Share the month on screen (in the weekly view, the month of the shown week) as CSV.
  const { exportMonthReport } = useCsvExport();
  const shareMonth = mode === 'month' ? month : getMonthOf(weekAnchor);

  const toggle = (
    <View style={styles.toggleRow}>
      <MonoSegmented<ViewMode>
        value={mode}
        onValueChange={setMode}
        options={[
          { value: 'month', label: t('report.viewMonth') },
          { value: 'week', label: t('report.viewWeek') },
        ]}
        style={styles.toggle}
      />
      <IconButton
        icon="export-variant"
        accessibilityLabel={t('report.shareMonth')}
        onPress={() => void exportMonthReport(shareMonth)}
        style={styles.share}
      />
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background, paddingTop: insets.top }]}>
      {mode === 'month' ? (
        <MonthReport month={month} currentMonth={currentMonth} today={today} onChangeMonth={setMonth} toggle={toggle} />
      ) : (
        <WeekReport anchor={weekAnchor} today={today} onChangeAnchor={setWeekAnchor} toggle={toggle} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: Spacing.md },
  toggle: { width: Size.segmented },
  share: { width: Size.touch, height: Size.touch, margin: 0 },
});
