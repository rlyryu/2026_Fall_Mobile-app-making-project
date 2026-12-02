import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { type AccessibilityActionEvent, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useTheme } from 'react-native-paper';
import Animated, {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppIcon } from '@/components/common/app-icon';
import { Animation, Size } from '@/constants/theme';
import { idsBySlot, moveItem, moveSlot, slotAt, type Slots, slotsOf } from '@/lib/order';
import type { Habit } from '@/lib/types';

import { HabitListRow } from './habit-list-row';

const ROW = Size.reorderRow;
const SETTLE = { duration: Animation.fast };

interface Props {
  /** In their current order. */
  habits: readonly Habit[];
  emojiOf: (habit: Habit) => string | null | undefined;
  /** Saves the new order; resolves to whether it was saved. */
  onReorder: (ids: number[]) => Promise<boolean>;
}

/**
 * Rows reordered by dragging their handle. Rows are absolutely placed by slot, so the others
 * make room while one is dragged. Screen readers get "move up / down" actions on the handle.
 */
export function ReorderList({ habits, emojiOf, onReorder }: Props) {
  const slots = useSharedValue<Slots>(slotsOf(habits.map((h) => h.id)));

  // Follow changes that come from the database.
  useEffect(() => {
    slots.set(slotsOf(habits.map((h) => h.id)));
  }, [habits, slots]);

  const commit = async (ids: number[]) => {
    if (ids.every((id, i) => habits[i]?.id === id)) return;
    // Not saved: put the rows back.
    if (!(await onReorder(ids))) slots.set(slotsOf(habits.map((h) => h.id)));
  };

  const step = (id: number, delta: -1 | 1) => {
    const ids = idsBySlot(slots.get());
    const next = moveItem(ids, ids.indexOf(id), delta);
    slots.set(slotsOf(next));
    void commit(next);
  };

  return (
    <View style={{ height: habits.length * ROW }}>
      {habits.map((habit, index) => (
        <Row
          key={habit.id}
          habit={habit}
          emoji={emojiOf(habit)}
          index={index}
          count={habits.length}
          slots={slots}
          onDrop={commit}
          onStep={step}
        />
      ))}
    </View>
  );
}

interface RowProps {
  habit: Habit;
  emoji: string | null | undefined;
  index: number;
  count: number;
  slots: SharedValue<Slots>;
  onDrop: (ids: number[]) => void;
  onStep: (id: number, delta: -1 | 1) => void;
}

function Row({ habit, emoji, index, count, slots, onDrop, onStep }: RowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id } = habit;
  const top = useSharedValue(index * ROW);
  const startTop = useSharedValue(0);
  const dragging = useSharedValue(false);

  // Slide to the slot when another row's drag moves this one.
  useAnimatedReaction(
    () => slots.get()[id],
    (slot) => {
      if (slot !== undefined && !dragging.get()) top.set(withTiming(slot * ROW, SETTLE));
    },
  );

  const pan = usePanGesture({
    // The handle is only for dragging, so start at once (before the list can scroll).
    minDistance: 0,
    onActivate: () => {
      dragging.set(true);
      startTop.set(slots.get()[id] * ROW);
    },
    onUpdate: (e) => {
      const next = Math.max(0, Math.min((count - 1) * ROW, startTop.get() + e.translationY));
      top.set(next);
      const to = slotAt(next, ROW, count);
      if (to !== slots.get()[id]) slots.set(moveSlot(slots.get(), id, to));
    },
    onFinalize: () => {
      if (!dragging.get()) return;
      dragging.set(false);
      top.set(withTiming(slots.get()[id] * ROW, SETTLE));
      scheduleOnRN(onDrop, idsBySlot(slots.get()));
    },
  });

  const paper = theme.colors.background;
  const lifted = theme.colors.surfaceVariant;
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: top.get() }],
    zIndex: dragging.get() ? 1 : 0,
    backgroundColor: dragging.get() ? lifted : paper,
  }));

  const onAccessibilityAction = (e: AccessibilityActionEvent) =>
    onStep(id, e.nativeEvent.actionName === 'moveUp' ? -1 : 1);

  return (
    <Animated.View style={[styles.row, animated]}>
      <HabitListRow
        habit={habit}
        emoji={emoji}
        style={styles.content}
        actions={
          <GestureDetector gesture={pan}>
            <View
              style={styles.handle}
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={t('habits.dragHandle', { name: habit.name })}
              accessibilityActions={[
                { name: 'moveUp', label: t('habits.moveUp', { name: habit.name }) },
                { name: 'moveDown', label: t('habits.moveDown', { name: habit.name }) },
              ]}
              onAccessibilityAction={onAccessibilityAction}>
              <AppIcon name="drag" color={theme.colors.onSurface} />
            </View>
          </GestureDetector>
        }
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { position: 'absolute', top: 0, left: 0, right: 0, height: ROW },
  content: { height: ROW, paddingVertical: 0, paddingRight: 0 },
  handle: { width: Size.touch, height: ROW, alignItems: 'center', justifyContent: 'center' },
});
