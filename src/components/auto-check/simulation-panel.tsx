import { format } from 'date-fns';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';

import { ChoiceChips } from '@/components/habit-form/choice-chips';
import { Border, Opacity, Radius, Spacing } from '@/constants/theme';
import { deleteAutoLogs } from '@/db/logs';
import { useLogicalToday } from '@/hooks/use-logical-today';
import { useSettings } from '@/hooks/use-settings';
import { getIntegrations } from '@/integrations';
import { runAutoChecks } from '@/integrations/run-auto-checks';
import { defaultScenario } from '@/integrations/simulated/scenario';
import { setOverride, useSimulationVersion } from '@/integrations/simulated/store';
import { getSleepQueryRange } from '@/lib/auto-check';
import { DEFAULT_WAKE_SCREEN_RULE } from '@/lib/auto-rule';
import type { ISODate } from '@/lib/types';
import {
  evaluateWakeScreen,
  getWakeTime,
  SCREEN_LOOKBACK_MS,
  type WakeScreenEvaluation,
} from '@/lib/wake-screen';

type WakeChoice = 'default' | 60 | 40 | 10 | 'none';
type ScreenChoice = 'default' | 0 | 3 | 7 | 'lock7';

const MIN = 60_000;
// Remembered while the app runs, like the overrides themselves.
let remembered: { wake: WakeChoice; screen: ScreenChoice } = { wake: 'default', screen: 'default' };

async function previewToday(date: ISODate, dayStartHour: number): Promise<WakeScreenEvaluation> {
  const { sleep, screen } = getIntegrations();
  const now = Date.now();
  const rule = DEFAULT_WAKE_SCREEN_RULE;
  const { from, to } = getSleepQueryRange(date, dayStartHour);
  const sessions = (await sleep.readSleep(from, to)) ?? [];
  const wake = getWakeTime(sessions, date, dayStartHour, rule);
  const events = wake === null ? [] : await screen.readScreenEvents(wake - SCREEN_LOOKBACK_MS, now);
  return evaluateWakeScreen({ rule, date, dayStartHour, sleep: sessions, screen: events, now });
}

/**
 * Class-version demo: choose today's simulated wake-up and phone use, run the auto check now,
 * and see what the default rule would decide. Only shown while the sources are simulated.
 */
export function SimulationPanel() {
  const { t } = useTranslation();
  const theme = useTheme();
  const db = useSQLiteContext();
  const { settings, dateLocale } = useSettings();
  const today = useLogicalToday();
  const version = useSimulationVersion();

  const [choice, setChoice] = useState(remembered);
  const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<WakeScreenEvaluation | null>(null);

  useEffect(() => {
    let cancelled = false;
    previewToday(today, settings.dayStartHour).then(
      (p) => {
        if (!cancelled) setPreview(p);
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [today, settings.dayStartHour, version]);

  const apply = (next: { wake: WakeChoice; screen: ScreenChoice }) => {
    remembered = next;
    setChoice(next);
    setMessage(null);
    if (next.wake === 'default' && next.screen === 'default') {
      setOverride(today, null);
      return;
    }
    const base = defaultScenario(today);
    const now = Date.now();
    setOverride(today, {
      ...base,
      wake: next.wake === 'default' ? base.wake : next.wake === 'none' ? null : now - next.wake * MIN,
      screenMinAfterWake:
        next.screen === 'default' ? base.screenMinAfterWake : next.screen === 'lock7' ? 7 : next.screen,
      lockScreenOnly: next.screen === 'default' ? base.lockScreenOnly : next.screen === 'lock7',
    });
  };

  const run = async () => {
    await runAutoChecks(db, getIntegrations(), settings);
    setMessage(t('autoCheck.simDone'));
  };
  const clear = async () => {
    await deleteAutoLogs(db, today);
    setMessage(t('autoCheck.simCleared'));
  };

  const resultText = preview
    ? t(
        preview.result === 'met'
          ? 'autoCheck.resultMet'
          : preview.result === 'not_met'
            ? 'autoCheck.resultNotMet'
            : preview.result === 'pending'
              ? 'autoCheck.resultPending'
              : 'autoCheck.resultNoData',
      )
    : '…';
  const hint = { color: theme.colors.onSurfaceVariant, opacity: Opacity.secondaryText };

  return (
    <View style={[styles.card, { borderColor: theme.colors.outlineVariant }]}>
      <Text variant="titleSmall">{t('autoCheck.simTitle')}</Text>
      <Text variant="bodySmall" style={hint}>
        {t('autoCheck.simHint')}
      </Text>

      <Text variant="labelMedium">{t('autoCheck.simWake')}</Text>
      <ChoiceChips<WakeChoice>
        options={[
          { value: 'default', label: t('autoCheck.simDefault') },
          ...([60, 40, 10] as const).map((n) => ({ value: n, label: t('autoCheck.simWakeAgo', { count: n }) })),
          { value: 'none', label: t('autoCheck.simWakeNone') },
        ]}
        isSelected={(v) => choice.wake === v}
        onPress={(v) => apply({ ...choice, wake: v })}
      />

      <Text variant="labelMedium">{t('autoCheck.simScreen')}</Text>
      <ChoiceChips<ScreenChoice>
        options={[
          { value: 'default', label: t('autoCheck.simDefault') },
          { value: 0, label: t('autoCheck.simScreenNone') },
          ...([3, 7] as const).map((n) => ({ value: n, label: t('autoCheck.simScreenMin', { count: n }) })),
          { value: 'lock7', label: t('autoCheck.simScreenLock', { count: 7 }) },
        ]}
        isSelected={(v) => choice.screen === v}
        onPress={(v) => apply({ ...choice, screen: v })}
      />

      <View accessible accessibilityLiveRegion="polite">
        <Text variant="bodyMedium">{t('autoCheck.simPreview', { result: resultText })}</Text>
        {preview?.wake != null ? (
          <Text variant="bodySmall" style={hint}>
            {t('autoCheck.simPreviewDetail', {
              wake: format(new Date(preview.wake), t('dateFormat.time'), { locale: dateLocale }),
              window: DEFAULT_WAKE_SCREEN_RULE.windowMin,
              screen: preview.screenMs === null ? '–' : (preview.screenMs / MIN).toFixed(1),
            })}
          </Text>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Button mode="contained" onPress={() => void run()}>
          {t('autoCheck.simRun')}
        </Button>
        <Button mode="outlined" onPress={() => void clear()}>
          {t('autoCheck.simClear')}
        </Button>
      </View>
      {message ? (
        <Text variant="bodySmall" accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: Border.width, borderRadius: Radius.md, padding: Spacing.md, gap: Spacing.sm },
  actions: { gap: Spacing.sm },
});
