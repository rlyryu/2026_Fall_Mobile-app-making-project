import { format } from 'date-fns';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Dialog, IconButton, Portal, Text, useTheme } from 'react-native-paper';

import { AppDialog, DialogButtons } from '@/components/common/app-dialog';
import { Border, Size, Spacing, Weight } from '@/constants/theme';
import { useSettings } from '@/hooks/use-settings';
import { buildMonthWeeks } from '@/lib/calendar';
import { addMonths, getMonthOf, getMonthRange, parseISODate } from '@/lib/date';
import type { ISODate } from '@/lib/types';
import { orderedWeekdays } from '@/lib/week';

interface Props {
  value: ISODate;
  /** Logical today: outlined in the grid. */
  today: ISODate;
  onDismiss: () => void;
  onSelect: (date: ISODate) => void;
}

/**
 * Pick a date from a month grid, in the app's own square style: the picked day is filled with
 * ink, today is outlined. Weeks follow the week-start setting. Mount only while open.
 */
export function DatePickerDialog({ value, today, onDismiss, onSelect }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { settings, dateLocale } = useSettings();
  const [selected, setSelected] = useState(value);
  const [month, setMonth] = useState(() => getMonthOf(value));
  const ink = theme.colors.onSurface;

  const fmt = (date: ISODate, key: 'dateFormat.full' | 'dateFormat.month') =>
    format(parseISODate(date), t(key), { locale: dateLocale });

  return (
    <Portal>
      <AppDialog visible onDismiss={onDismiss}>
        <Dialog.Content style={styles.content}>
          <View style={[styles.header, { borderBottomColor: theme.colors.outlineVariant }]}>
            <Text variant="titleMedium" accessibilityRole="header" accessibilityLiveRegion="polite">
              {fmt(getMonthRange(month).start, 'dateFormat.month')}
            </Text>
            <View style={styles.nav}>
              <IconButton
                icon="chevron-left"
                style={styles.navButton}
                onPress={() => setMonth((m) => addMonths(m, -1))}
                accessibilityLabel={t('report.prevMonth')}
              />
              <IconButton
                icon="chevron-right"
                style={styles.navButton}
                onPress={() => setMonth((m) => addMonths(m, 1))}
                accessibilityLabel={t('report.nextMonth')}
              />
            </View>
          </View>

          <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {orderedWeekdays(settings.weekStart).map((d) => (
              <Text key={d} variant="labelMedium" style={[styles.weekday, { color: theme.colors.onSurfaceVariant }]}>
                {t(`weekday.${d}`)}
              </Text>
            ))}
          </View>

          {buildMonthWeeks(month, settings.weekStart).map((week) => (
            <View key={week[0].date} style={styles.row}>
              {week.map((d) => {
                if (!d.inMonth) return <View key={d.date} style={styles.cell} />;
                const isSelected = d.date === selected;
                const isToday = d.date === today;
                return (
                  <Pressable
                    key={d.date}
                    onPress={() => setSelected(d.date)}
                    accessibilityRole="button"
                    accessibilityLabel={`${fmt(d.date, 'dateFormat.full')}${isToday ? `, ${t('today.todayBadge')}` : ''}`}
                    accessibilityState={{ selected: isSelected }}
                    style={[
                      styles.cell,
                      isToday && { borderColor: ink },
                      isSelected && { backgroundColor: ink, borderColor: ink },
                    ]}>
                    <Text
                      variant="labelMedium"
                      style={[(isSelected || isToday) && styles.bold, isSelected && { color: theme.colors.background }]}>
                      {Number(d.date.slice(8))}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </Dialog.Content>
        <DialogButtons
          buttons={[
            { label: t('common.cancel'), onPress: onDismiss },
            { label: t('common.ok'), onPress: () => onSelect(selected), primary: true },
          ]}
        />
      </AppDialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: Spacing.md, gap: Spacing.hair },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: Border.width,
  },
  nav: { flexDirection: 'row' },
  navButton: { margin: 0, width: Size.sectionButton, height: Size.sectionButton },
  row: { flexDirection: 'row', gap: Spacing.hair },
  weekday: { flex: 1, textAlign: 'center', paddingVertical: Spacing.sm },
  // Transparent border on every cell, so outlining today doesn't move its number.
  cell: {
    flex: 1,
    height: Size.calendarCell,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: Border.width,
    borderColor: 'transparent',
  },
  bold: { fontWeight: Weight.bold },
});
