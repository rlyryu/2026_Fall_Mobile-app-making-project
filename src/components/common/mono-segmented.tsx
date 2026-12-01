import type { StyleProp, ViewStyle } from 'react-native';
import { SegmentedButtons, useTheme } from 'react-native-paper';
import { Weight } from '@/constants/theme';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  /** Spoken label when the visible one is abbreviated. */
  accessibilityLabel?: string;
}

interface Props<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly SegmentOption<T>[];
  style?: StyleProp<ViewStyle>;
}

/**
 * Square segmented control: ink outline, selected segment = ink fill with paper text (bold).
 * Paper's default (rounded, tinted, with a check/icon) is overridden through a local theme.
 */
export function MonoSegmented<T extends string>({ value, onValueChange, options, style }: Props<T>) {
  const theme = useTheme();
  const ink = theme.colors.onSurface;
  const paper = theme.colors.background;

  return (
    <SegmentedButtons<T>
      value={value}
      onValueChange={onValueChange}
      style={style}
      theme={{
        roundness: 0,
        colors: { secondaryContainer: ink, onSecondaryContainer: paper, outline: ink, onSurface: ink },
      }}
      buttons={options.map((o) => ({
        value: o.value,
        label: o.label,
        accessibilityLabel: o.accessibilityLabel,
        showSelectedCheck: false,
        labelStyle: { fontWeight: o.value === value ? Weight.bold : Weight.regular },
      }))}
    />
  );
}
