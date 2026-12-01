import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';

import { StatusBadge, unsupportedMessageKey } from '@/components/auto-check/integration-status';
import { MonoSwitch } from '@/components/common/mono-switch';
import { Opacity, Spacing } from '@/constants/theme';
import { useIntegrationStatus } from '@/hooks/use-integration-status';
import { type AutoRule, DEFAULT_WAKE_SCREEN_RULE } from '@/lib/auto-rule';

import { ChoiceChips } from './choice-chips';

const WINDOW_OPTIONS = [15, 30, 45, 60] as const;
const MAX_OPTIONS = [1, 3, 5, 10] as const;

interface Props {
  value: AutoRule | null;
  onChange: (rule: AutoRule | null) => void;
}

/**
 * Auto-check toggle + parameters for a check habit. Shows whether this build can actually run
 * it (Expo Go can't) and links to the connection/permission screen.
 */
export function AutoCheckField({ value, onChange }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { statuses } = useIntegrationStatus();
  const hint = { color: theme.colors.onSurfaceVariant, opacity: Opacity.secondaryText };

  const unsupported =
    statuses?.sleep.state === 'unsupported' ? statuses.sleep : statuses?.screen.state === 'unsupported' ? statuses.screen : null;
  const allReady = statuses?.sleep.state === 'ready' && statuses.screen.state === 'ready';
  const simulated = [statuses?.sleep, statuses?.screen].some((s) => s?.state === 'ready' && s.simulated);

  return (
    <View style={styles.wrap}>
      <View style={styles.switchRow}>
        <Text variant="bodyLarge" style={styles.flex}>
          {t('habitForm.autoWakeScreen')}
        </Text>
        <MonoSwitch
          value={value !== null}
          onValueChange={(on) => onChange(on ? { ...DEFAULT_WAKE_SCREEN_RULE } : null)}
          accessibilityLabel={t('habitForm.autoWakeScreen')}
        />
      </View>

      {value ? (
        <>
          <Text variant="bodySmall" style={hint}>
            {t('habitForm.autoWakeScreenHint', { window: value.windowMin, max: value.maxScreenMin })}
          </Text>

          <Text variant="labelMedium">{t('habitForm.autoWindow')}</Text>
          <ChoiceChips<number>
            options={WINDOW_OPTIONS.map((n) => ({ value: n, label: t('habitForm.minutes', { count: n }) }))}
            isSelected={(n) => value.windowMin === n}
            onPress={(n) => onChange({ ...value, windowMin: n, maxScreenMin: Math.min(value.maxScreenMin, n) })}
          />

          <Text variant="labelMedium">{t('habitForm.autoMaxScreen')}</Text>
          <ChoiceChips<number>
            options={MAX_OPTIONS.filter((n) => n <= value.windowMin).map((n) => ({
              value: n,
              label: t('habitForm.minutes', { count: n }),
            }))}
            isSelected={(n) => value.maxScreenMin === n}
            onPress={(n) => onChange({ ...value, maxScreenMin: n })}
          />

          {simulated ? (
            <View style={styles.status}>
              <Text variant="bodySmall" style={hint}>
                {t('autoCheck.formSimulated')}
              </Text>
              <Button mode="text" compact icon="link-variant" onPress={() => router.push('/auto-check')} style={styles.link}>
                {t('habitForm.autoSetup')}
              </Button>
            </View>
          ) : null}

          {statuses && !allReady ? (
            <View style={styles.status}>
              {unsupported?.state === 'unsupported' ? (
                <Text variant="bodySmall" style={hint}>
                  {t(unsupportedMessageKey(unsupported.reason))}
                </Text>
              ) : (
                <>
                  <StatusBadge title={t('autoCheck.sleepTitle')} status={statuses.sleep} />
                  <StatusBadge title={t('autoCheck.screenTitle')} status={statuses.screen} />
                </>
              )}
              <Button mode="text" compact icon="link-variant" onPress={() => router.push('/auto-check')} style={styles.link}>
                {t('habitForm.autoSetup')}
              </Button>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  flex: { flex: 1 },
  status: { gap: Spacing.xs },
  link: { alignSelf: 'flex-start' },
});
