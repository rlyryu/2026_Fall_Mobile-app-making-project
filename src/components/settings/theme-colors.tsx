import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { FormSection } from '@/components/common/form-section';
import { Border, Size, Spacing } from '@/constants/theme';
import { DARK_PALETTE, LIGHT_PALETTE } from '@/lib/palette';

import { ColorPickerDialog } from './color-picker-dialog';

/** With the defaults: butter yellow and powder blue, the reference colors in the design file. */
const BACKGROUND_PRESETS = [LIGHT_PALETTE.paper, '#F0E79C', '#A2C8F1', DARK_PALETTE.paper];
const ACCENT_PRESETS = [LIGHT_PALETTE.ink, DARK_PALETTE.ink];

type Target = 'background' | 'accent';

interface Props {
  /** Stored choices; null = default. */
  background: string | null;
  accent: string | null;
  onChange: (target: Target, hex: string | null) => void;
  /** Both colors back to the default. */
  onReset: () => void;
}

/** Settings → Theme: "Background □   Accent □", each opening the color picker. */
export function ThemeColors({ background, accent, onChange, onReset }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [editing, setEditing] = useState<Target | null>(null);
  // What is on screen now (the default when nothing is chosen).
  const current = { background: theme.colors.background, accent: theme.colors.onSurface };

  const slot = (target: Target, label: string) => (
    <TouchableRipple
      style={styles.slot}
      onPress={() => setEditing(target)}
      accessibilityRole="button"
      accessibilityLabel={t('settings.colorSlotA11y', { label, color: current[target].toUpperCase() })}>
      <View style={styles.slotBody}>
        <Text variant="bodyLarge">{label}</Text>
        <View style={[styles.square, { backgroundColor: current[target], borderColor: theme.colors.outline }]} />
      </View>
    </TouchableRipple>
  );

  return (
    <FormSection label={t('settings.theme')}>
      <View style={styles.row}>
        {slot('background', t('settings.backgroundColor'))}
        {slot('accent', t('settings.accentColor'))}
      </View>
      <Button
        mode="outlined"
        onPress={onReset}
        disabled={background === null && accent === null}
        style={styles.reset}>
        {t('settings.themeReset')}
      </Button>

      {editing ? (
        <ColorPickerDialog
          title={t(editing === 'background' ? 'settings.backgroundColor' : 'settings.accentColor')}
          value={current[editing].toUpperCase()}
          against={current[editing === 'background' ? 'accent' : 'background']}
          presets={editing === 'background' ? BACKGROUND_PRESETS : ACCENT_PRESETS}
          onDismiss={() => setEditing(null)}
          onSelect={(hex) => {
            setEditing(null);
            onChange(editing, hex);
          }}
        />
      ) : null}
    </FormSection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.lg },
  slot: { flex: 1 },
  slotBody: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: Size.touch },
  square: { width: Size.colorSquare, height: Size.colorSquare, borderWidth: Border.width },
  reset: { alignSelf: 'flex-start' },
});
