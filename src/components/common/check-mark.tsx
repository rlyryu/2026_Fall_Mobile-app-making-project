import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';

import { Border, Radius, Size } from '@/constants/theme';
import { getContrastingTextColor, isValidHexColor } from '@/lib/colors';

interface Props {
  checked: boolean;
  color: string;
  /**
   * 0-1. For quantity habits that are not done yet: fills the square from the bottom, like a
   * glass filling up. Ignored when `checked`.
   */
  ratio?: number;
}

/**
 * Filled square with a check = done; outlined square = not done (optionally part-filled).
 * (State is conveyed by shape, not only by color.)
 */
export function CheckMark({ checked, color, ratio }: Props) {
  const theme = useTheme();
  // `color` may be a theme color that is not `#RRGGBB` (Paper's defaults are rgba strings).
  const checkColor = isValidHexColor(color) ? getContrastingTextColor(color) : theme.colors.background;
  const fill = !checked && ratio !== undefined ? Math.max(0, Math.min(1, ratio)) : 0;
  return (
    <View
      style={[styles.square, { borderColor: color }, checked && { backgroundColor: color }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {fill > 0 ? (
        <View style={[styles.fill, { height: `${Math.round(fill * 100)}%`, backgroundColor: color }]} />
      ) : null}
      {checked ? (
        <MaterialCommunityIcons name="check" size={Size.checkMark * 0.75} color={checkColor} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  square: {
    width: Size.checkMark,
    height: Size.checkMark,
    borderRadius: Radius.sm,
    borderWidth: Border.markerWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
