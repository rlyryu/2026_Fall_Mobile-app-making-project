/**
 * The pieces every dialog is built from, so they all look like the design: a square box with a
 * 1px ink outline, and full-width buttons (outlined for the others, solid for the main one).
 */
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Dialog, useTheme } from 'react-native-paper';

import { Border, Spacing } from '@/constants/theme';

export function AppDialog({ style, ...props }: ComponentProps<typeof Dialog>) {
  const theme = useTheme();
  return (
    <Dialog {...props} style={[{ borderWidth: Border.width, borderColor: theme.colors.onSurface }, style]} />
  );
}

export interface DialogButton {
  label: string;
  onPress: () => void;
  /** The solid button; at most one per dialog. */
  primary?: boolean;
  disabled?: boolean;
}

export function DialogButtons({ buttons }: { buttons: readonly DialogButton[] }) {
  return (
    <View style={styles.row}>
      {buttons.map((b) => (
        <Button
          key={b.label}
          mode={b.primary ? 'contained' : 'outlined'}
          disabled={b.disabled}
          onPress={b.onPress}
          style={styles.button}
          compact>
          {b.label}
        </Button>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  button: { flex: 1 },
});
