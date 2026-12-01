import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { IconButton, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { CheckMark } from '@/components/common/check-mark';
import { ProgressBar } from '@/components/common/progress-bar';
import { StreakCount } from '@/components/today/streak-count';
import { Border, Opacity, Radius, Size, Spacing, Weight } from '@/constants/theme';
import { describeQuantity } from '@/lib/quantity';
import type { TodayItem } from '@/lib/today';
import { formatNumber } from '@/lib/validation';

interface Props {
  item: TodayItem;
  onToggle: () => void;
  onStep: (direction: 1 | -1) => void;
  onEditValue: () => void;
  /** Current streak; omitted when there is none. `label` is its spoken form. */
  streak?: { count: number; label: string };
  hasPhoto: boolean;
  onPhoto: () => void;
  /** Open the habit's detail (tapping the name). */
  onOpen: () => void;
}

/** One Home row. The checkbox checks; the name side opens the habit's detail. */
export function HabitRow({ item, onToggle, onStep, onEditValue, streak, hasPhoto, onPhoto, onOpen }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { habit, state, week } = item;
  const done = state === 'done';
  const ink = theme.colors.onSurface;
  const secondary = { color: theme.colors.onSurfaceVariant, opacity: Opacity.secondaryText };

  const weekLine = week ? (
    <Text variant="bodySmall" style={secondary}>
      {t('today.weekProgress', { done: week.completedDays, target: week.target })}
      {week.achieved ? ` · ${t('today.weekAchieved')}` : ''}
    </Text>
  ) : null;

  const nameLine = (
    <Text variant="bodyLarge" numberOfLines={2}>
      {habit.name}
    </Text>
  );

  const streakCount = streak ? <StreakCount count={streak.count} label={streak.label} /> : null;

  // Filled camera = a photo is attached (shape, not color).
  const photoButton = (
    <IconButton
      icon={hasPhoto ? 'camera' : 'camera-outline'}
      size={Size.photoIcon}
      onPress={onPhoto}
      accessibilityLabel={t(hasPhoto ? 'photo.change' : 'photo.add', { name: habit.name })}
      style={styles.iconButton}
    />
  );

  const rowStyle = [styles.row, { borderBottomColor: theme.colors.outlineVariant }];

  const openLabel = t('habits.openDetail', { name: habit.name });

  if (habit.type === 'check') {
    return (
      <View style={[rowStyle, styles.checkRow]}>
        {/* Three separate targets side by side: check, open detail, photo. */}
        <TouchableRipple
          onPress={onToggle}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          accessibilityLabel={habit.name}
          style={styles.toggle}>
          <CheckMark checked={done} color={ink} />
        </TouchableRipple>
        <TouchableRipple
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={streak ? `${openLabel}, ${streak.label}` : openLabel}
          style={styles.open}>
          <View style={styles.content}>
            <View style={styles.body}>
              {nameLine}
              {weekLine}
            </View>
            {streakCount}
          </View>
        </TouchableRipple>
        {photoButton}
      </View>
    );
  }

  // quantity
  const atMost = habit.goalDirection === 'at_most';
  const q = describeQuantity(habit, item.value);
  const unit = habit.unit ? ` ${habit.unit}` : '';
  const valueText = q.recorded
    ? formatNumber(item.value ?? 0)
    : atMost
      ? t('today.unrecorded')
      : '0';
  const goalText = `${atMost ? '≤' : '/'} ${formatNumber(habit.goalValue)}${unit}`;
  const barColor = q.over ? theme.colors.error : ink;

  return (
    <View style={rowStyle}>
      <View style={styles.content}>
        <CheckMark checked={done} color={ink} ratio={atMost ? undefined : q.ratio} />
        <View style={styles.body}>
          <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={openLabel}>
            {nameLine}
          </Pressable>
          {/* Beside the stepper there is no room, so streak and camera go under the name. */}
          <View style={styles.meta}>
            {streakCount}
            {photoButton}
          </View>
          {weekLine}
          <ProgressBar ratio={q.ratio} color={barColor} />
        </View>
        <View style={styles.stepper}>
          <IconButton
            icon="minus"
            onPress={() => onStep(-1)}
            accessibilityLabel={t('today.decrease')}
            style={styles.iconButton}
          />
          <TouchableRipple
            onPress={onEditValue}
            accessibilityRole="button"
            accessibilityLabel={`${habit.name} ${valueText} ${goalText}`}
            style={styles.value}>
            <View style={styles.valueInner}>
              <Text
                variant="titleMedium"
                style={[
                  done && styles.bold,
                  q.over && { color: theme.colors.error },
                  !q.recorded && { color: theme.colors.onSurfaceVariant },
                ]}>
                {valueText}
              </Text>
              <Text variant="labelSmall" style={secondary}>
                {goalText}
              </Text>
            </View>
          </TouchableRipple>
          <IconButton
            icon="plus"
            onPress={() => onStep(1)}
            accessibilityLabel={t('today.increase')}
            style={styles.iconButton}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: Border.width,
    minHeight: Size.touch + Spacing.sm,
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  // The 48px camera button supplies the right and vertical padding itself.
  checkRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 0, paddingRight: Spacing.xs, paddingVertical: 0 },
  // md + 24px box + sm = a 48px wide, full-height checkbox target.
  toggle: { alignSelf: 'stretch', justifyContent: 'center', paddingLeft: Spacing.md, paddingRight: Spacing.sm },
  open: { flex: 1, minHeight: Size.touch + Spacing.sm, justifyContent: 'center', paddingLeft: Spacing.sm, paddingVertical: Spacing.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  body: { flex: 1, gap: Spacing.xs },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { width: Size.touch, height: Size.touch, margin: 0 },
  value: { minWidth: Size.touch + Spacing.md, minHeight: Size.touch, justifyContent: 'center', borderRadius: Radius.md },
  valueInner: { alignItems: 'center', paddingHorizontal: Spacing.xs },
  bold: { fontWeight: Weight.bold },
});
