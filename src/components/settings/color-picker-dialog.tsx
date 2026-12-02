import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Dialog, Portal, Text, useTheme } from 'react-native-paper';
import ColorPicker, { type ColorPickerRef, HueSlider, Panel1 } from 'reanimated-color-picker';

import { AppDialog, DialogButtons } from '@/components/common/app-dialog';
import { Border, Radius, Size, Spacing } from '@/constants/theme';
import { normalizeHexColor } from '@/lib/colors';
import { COLOR_HISTORY_SIZE, contrastRatio, MIN_READABLE_CONTRAST } from '@/lib/palette';

interface Props {
  title: string;
  /** `#RRGGBB` in use right now. */
  value: string;
  /** The other color in use (background for the accent and vice versa), for the legibility hint. */
  against: string;
  /** Recently chosen colors, newest first. */
  history: readonly string[];
  onDismiss: () => void;
  /** `null` = go back to the default for this color. */
  onSelect: (hex: string | null) => void;
}

/** Gradient color picker: saturation/brightness panel, hue strip and history. Mount only while open. */
export function ColorPickerDialog({ title, value, against, history, onDismiss, onSelect }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const picker = useRef<ColorPickerRef>(null);
  const [color, setColor] = useState(value);
  const hardToRead = contrastRatio(color, against) < MIN_READABLE_CONTRAST;
  const frame = { borderWidth: Border.width, borderColor: theme.colors.outline, borderRadius: Radius.sm };
  // The gradient panel and hue strip are outlined in ink.
  const gradientFrame = { ...frame, borderColor: theme.colors.onSurface };

  return (
    <Portal>
      <AppDialog visible onDismiss={onDismiss}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          <ColorPicker
            ref={picker}
            // Initial color only: feeding the draft back would fight the drag.
            value={value}
            sliderThickness={Size.colorSlider}
            thumbSize={Size.colorSlider}
            onCompleteJS={({ hex }) => setColor(normalizeHexColor(hex) ?? value)}
            style={styles.content}>
            <Panel1 style={[styles.panel, gradientFrame]} />
            <HueSlider style={gradientFrame} />
          </ColorPicker>

          <View style={styles.history}>
            <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {t('settings.colorHistory')}
            </Text>
            <View style={styles.chips}>
              {/* A fixed number of slots; unused ones stay dashed. */}
              {Array.from({ length: COLOR_HISTORY_SIZE }, (_, i) => {
                const past = history[i];
                if (!past) return <View key={i} style={[styles.square, frame, styles.empty]} />;
                return (
                  <Pressable
                    key={past}
                    onPress={() => {
                      picker.current?.setColor(past);
                      setColor(past);
                    }}
                    // Vertical only: sideways slop would overlap the neighbouring chip.
                    hitSlop={{ top: Spacing.sm, bottom: Spacing.sm }}
                    accessibilityRole="button"
                    accessibilityLabel={t('settings.colorFromHistory', { color: past })}
                    accessibilityState={{ selected: past === color }}
                    style={[styles.square, frame, { backgroundColor: past }]}
                  />
                );
              })}
            </View>
          </View>

          <View style={styles.row} accessible accessibilityLabel={t('settings.colorSelected', { color })}>
            <View style={[styles.square, frame, { backgroundColor: color }]} />
            <Text variant="bodyMedium">{color}</Text>
          </View>
          {hardToRead ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} accessibilityLiveRegion="polite">
              {t('settings.colorContrast')}
            </Text>
          ) : null}
        </Dialog.Content>
        <DialogButtons
          buttons={[
            { label: t('settings.colorDefault'), onPress: () => onSelect(null) },
            { label: t('common.cancel'), onPress: onDismiss },
            // OK without a change must not pin the default (it follows light / dark mode).
            { label: t('common.ok'), onPress: () => (color === value ? onDismiss() : onSelect(color)), primary: true },
          ]}
        />
      </AppDialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.md },
  panel: { height: Size.colorPanel },
  history: { gap: Spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  chips: { flexDirection: 'row', gap: Spacing.xs },
  square: { width: Size.colorChip, height: Size.colorChip },
  empty: { borderStyle: 'dashed' },
});
