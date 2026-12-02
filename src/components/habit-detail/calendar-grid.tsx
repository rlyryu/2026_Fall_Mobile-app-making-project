import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { DayStateMark } from '@/components/common/day-state-mark';
import { Size, Spacing, Weight } from '@/constants/theme';
import type { CalendarDay } from '@/lib/calendar';
import type { DayState } from '@/lib/stats';
import type { ISODate } from '@/lib/types';

interface Props {
  /** From `buildMonthWeeks(month, weekStart)`. Days with `inMonth: false` are left blank. */
  weeks: readonly (readonly CalendarDay[])[];
  /** Seven short labels in the same order as the columns (use `orderedWeekdays(weekStart)`). */
  weekdayLabels: readonly string[];
  today: ISODate;
  /** The SAME `getDayState` result the monthly report uses, so the two screens never disagree. */
  stateFor: (date: ISODate) => DayState;
  /** Spoken label for a cell, e.g. "11월 14일 물 마시기 완료". */
  labelFor: (date: ISODate, state: DayState) => string;
  /** Photo view: image per date, shown on done days instead of the hatch. Omit for marks only. */
  photoFor?: (date: ISODate) => string | undefined;
  /** Tapping a cell that shows a photo. */
  onOpenPhoto?: (date: ISODate) => void;
}

/** One habit, one month: 7 columns of square cells; the cell itself is the state mark. Records can't be edited here. */
export function CalendarGrid({ weeks, weekdayLabels, today, stateFor, labelFor, photoFor, onOpenPhoto }: Props) {
  const theme = useTheme();

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {weekdayLabels.map((w, i) => (
          <View key={`${w}-${i}`} style={styles.head} accessibilityElementsHidden importantForAccessibility="no">
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {w}
            </Text>
          </View>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]?.date} style={styles.row}>
          {week.map((d) => {
            if (!d.inMonth) return <View key={d.date} style={styles.cell} />;
            const state = stateFor(d.date);
            const isToday = d.date === today;
            // Dim the number where there is nothing to do (future / not scheduled).
            const dim =
              state === 'future'
                ? theme.colors.onSurfaceDisabled
                : state === 'not_scheduled'
                  ? theme.colors.outline
                  : undefined;
            // A photo is only drawn on a done day, so only those cells can be opened.
            const photo = state === 'done' ? photoFor?.(d.date) : undefined;
            const mark = (
              <DayStateMark state={state} size={Size.calendarCell} photoUri={photo}>
                <Text variant="labelMedium" style={[isToday && styles.bold, dim ? { color: dim } : null]}>
                  {Number(d.date.slice(8))}
                </Text>
              </DayStateMark>
            );
            return photo && onOpenPhoto ? (
              <Pressable
                key={d.date}
                onPress={() => onOpenPhoto(d.date)}
                accessibilityRole="imagebutton"
                accessibilityLabel={labelFor(d.date, state)}
                style={styles.cell}>
                {mark}
              </Pressable>
            ) : (
              <View key={d.date} accessible accessibilityLabel={labelFor(d.date, state)} style={styles.cell}>
                {mark}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: Spacing.md },
  row: { flexDirection: 'row' },
  head: { flex: 1, height: Size.touch / 2 + Spacing.xs, alignItems: 'center', justifyContent: 'center' },
  cell: { flex: 1, height: Size.calendarCell + Spacing.xs, alignItems: 'center', justifyContent: 'center' },
  bold: { fontWeight: Weight.bold },
});
