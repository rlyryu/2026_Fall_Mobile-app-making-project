import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';

import { Border, Opacity, Size } from '@/constants/theme';

interface Props {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/**
 * Square, two-tone switch that matches the monochrome look (Paper's Switch is round and
 * can't be squared). On = ink track with a paper knob, off = outlined track with an ink knob.
 */
export function MonoSwitch({ value, onValueChange, disabled, accessibilityLabel }: Props) {
  const theme = useTheme();
  const ink = theme.colors.onSurface;
  const paper = theme.colors.background;
  const slop = (Size.touch - Size.switchTrackHeight) / 2;

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      hitSlop={{ top: slop, bottom: slop, left: slop, right: slop }}
      onPress={() => onValueChange(!value)}
      style={[
        styles.track,
        {
          borderColor: ink,
          backgroundColor: value ? ink : 'transparent',
          justifyContent: value ? 'flex-end' : 'flex-start',
        },
        disabled ? { opacity: Opacity.disabled } : null,
      ]}>
      <View style={[styles.knob, { backgroundColor: value ? paper : ink }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: Size.switchTrackWidth,
    height: Size.switchTrackHeight,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: Border.width,
    padding: Size.switchInset - Border.width,
  },
  knob: { width: Size.switchKnob, height: Size.switchKnob },
});
