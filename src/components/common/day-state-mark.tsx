import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';

import { Border, Radius, Size, Spacing } from '@/constants/theme';
import type { DayState } from '@/lib/stats';

import { Hatch } from './hatch';

interface Props {
  state: DayState;
  /** Mark color (ink). Defaults to the theme's `onSurface`. */
  color?: string;
  /** Side of the square cell. */
  size?: number;
  /**
   * Optional label drawn in the middle (the day number in the habit detail calendar). On hatched
   * states it sits on a small background-colored chip so it stays readable.
   */
  children?: ReactNode;
  /** Proof photo drawn instead of the hatch on a done day (habit detail photo view). */
  photoUri?: string;
}

/**
 * Visual for one habit on one day. Shared by the monthly view and the habit detail calendar so
 * a given `getDayState` result always looks the same. The mark IS the cell: a square that is
 * distinguished by pattern, not color.
 * - done: hatched square
 * - partial: square whose lower half is hatched
 * - missed: empty square (solid outline)
 * - today_pending: tinted square (dashed outline)
 * - not_scheduled: short dash (or just the label)
 * - future: nothing (or just the label)
 * Decorative only: put the accessibility label on the containing cell.
 */
export function DayStateMark({ state, color, size = Size.dayStateMark, children, photoUri }: Props) {
  const theme = useTheme();
  const ink = color ?? theme.colors.onSurface;
  const inner = size - Border.width * 2;
  const square = { width: size, height: size, borderRadius: Radius.sm };

  let mark = null;
  let hatched = false;
  switch (state) {
    case 'done':
      hatched = true;
      mark = (
        <View style={[square, styles.outline, { borderColor: ink }]}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={{ width: inner, height: inner }} />
          ) : (
            <Hatch width={inner} height={inner} color={ink} />
          )}
        </View>
      );
      break;
    case 'partial': {
      hatched = true;
      const half = Math.floor(inner / 2);
      mark = (
        <View style={[square, styles.outline, styles.end, { borderColor: ink }]}>
          <Hatch width={inner} height={half} color={ink} />
        </View>
      );
      break;
    }
    case 'missed':
      mark = <View style={[square, styles.outline, { borderColor: ink }]} />;
      break;
    case 'today_pending':
      mark = (
        <View
          style={[
            square,
            styles.outline,
            styles.dashed,
            { borderColor: theme.colors.outline, backgroundColor: theme.colors.surfaceVariant },
          ]}
        />
      );
      break;
    case 'not_scheduled':
      if (!children) {
        const dash = Math.max(4, Math.round(size / 4));
        mark = <View style={{ width: dash, height: Border.width, backgroundColor: theme.colors.outline }} />;
      }
      break;
    case 'future':
      break;
  }

  return (
    <View
      style={[styles.box, { width: size, height: size }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {mark}
      {children ? (
        <View style={styles.label}>
          <View style={hatched ? [styles.chip, { backgroundColor: theme.colors.background }] : null}>{children}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: Border.width },
  dashed: { borderStyle: 'dashed' },
  /** Partial: pin the hatched lower half to the bottom of the square. */
  end: { justifyContent: 'flex-end' },
  label: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: Spacing.xs, borderRadius: Radius.sm },
});
