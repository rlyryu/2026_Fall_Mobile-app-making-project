import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Dialog, Portal, Text, useTheme } from 'react-native-paper';
import ColorPicker, { HueSlider, Panel1, Swatches } from 'reanimated-color-picker';

import { Border, Radius, Size, Spacing } from '@/constants/theme';
import { normalizeHexColor } from '@/lib/colors';
import { contrastRatio, MIN_READABLE_CONTRAST } from '@/lib/palette';

interface Props {
  title: string;
  /** `#RRGGBB` in use right now. */
  value: string;
  /** The other color in use (background for the accent and vice versa), for the legibility hint. */
  against: string;
  /** Ready-made colors under the gradient. */
  presets: string[];
  onDismiss: () => void;
  /** `null` = go back to the default for this color. */
  onSelect: (hex: string | null) => void;
}

/** Gradient color picker: saturation/brightness panel, hue strip and presets. Mount only while open. */
export function ColorPickerDialog({ title, value, against, presets, onDismiss, onSelect }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [color, setColor] = useState(value);
  const hardToRead = contrastRatio(color, against) < MIN_READABLE_CONTRAST;
  const frame = { borderWidth: Border.width, borderColor: theme.colors.outline, borderRadius: Radius.sm };

  return (
    <Portal>
      <Dialog visible onDismiss={onDismiss}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          <ColorPicker
            // Initial color only: feeding the draft back would fight the drag.
            value={value}
            sliderThickness={Size.colorSlider}
            thumbSize={Size.colorSlider}
            onCompleteJS={({ hex }) => setColor(normalizeHexColor(hex) ?? value)}
            style={styles.content}>
            <Panel1 style={[styles.panel, { borderRadius: Radius.sm }]} />
            <HueSlider style={{ borderRadius: Radius.sm }} />
            <Swatches colors={presets} style={styles.swatches} swatchStyle={[styles.square, frame]} />
          </ColorPicker>

          <View style={styles.preview} accessible accessibilityLabel={t('settings.colorSelected', { color })}>
            <View style={[styles.square, frame, { backgroundColor: color }]} />
            <Text variant="bodyMedium">{color}</Text>
          </View>
          {hardToRead ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} accessibilityLiveRegion="polite">
              {t('settings.colorContrast')}
            </Text>
          ) : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => onSelect(null)}>{t('settings.colorDefault')}</Button>
          <View style={styles.spacer} />
          <Button onPress={onDismiss}>{t('common.cancel')}</Button>
          {/* OK without a change must not pin the default (it follows light / dark mode). */}
          <Button onPress={() => (color === value ? onDismiss() : onSelect(color))}>{t('common.ok')}</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.md },
  panel: { height: Size.colorPanel },
  swatches: { justifyContent: 'flex-start', gap: Spacing.sm },
  square: { width: Size.colorSquare, height: Size.colorSquare, marginHorizontal: 0, marginBottom: 0 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  spacer: { flex: 1 },
});
