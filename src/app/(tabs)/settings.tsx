import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { useDialogs } from '@/components/common/dialogs';
import { FormSection } from '@/components/common/form-section';
import { MonoSegmented } from '@/components/common/mono-segmented';
import { MonoSwitch } from '@/components/common/mono-switch';
import { formatHour, HourPickerDialog } from '@/components/settings/hour-picker-dialog';
import { ThemeColors } from '@/components/settings/theme-colors';
import { Border, Opacity, Size, Spacing } from '@/constants/theme';
import { setSetting } from '@/db/settings';
import { useCsvExport } from '@/hooks/use-csv-export';
import { useSettings } from '@/hooks/use-settings';
import { addToColorHistory } from '@/lib/palette';
import type { AppSettings, LanguageSetting, WeekStart } from '@/lib/types';
import { requestNotificationPermission } from '@/notifications';

const DEFAULT_REMINDER_HOUR = 21;

interface RowProps {
  title: string;
  description?: string;
  /** Secondary text on the right (current value). */
  value?: string;
  /** Replaces the default chevron (e.g. a switch). */
  right?: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/** Borderless settings row with a hairline underneath: title (+ description) left, value / control right. */
function SettingRow({ title, description, value, right, onPress, disabled, accessibilityLabel }: RowProps) {
  const theme = useTheme();
  const body = (
    <View style={[styles.row, { borderBottomColor: theme.colors.outlineVariant }]}>
      <View style={styles.flex}>
        <Text variant="bodyLarge">{title}</Text>
        {description ? (
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {description}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
          {value}
        </Text>
      ) : null}
      {right ?? (onPress ? <Icon source="chevron-right" size={Size.chevron} color={theme.colors.onSurfaceVariant} /> : null)}
    </View>
  );
  if (!onPress) return body;
  return (
    <TouchableRipple
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!disabled }}>
      {body}
    </TouchableRipple>
  );
}

/**
 * Settings are stored in the `settings` table only. Changing them never touches habits or
 * logs (days_of_week stays ISO; week_start only affects display order and week boundaries).
 */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const { exportAllLogs } = useCsvExport();
  const dialogs = useDialogs();
  const [hourPicker, setHourPicker] = useState<'dayStart' | 'reminder' | null>(null);
  const [exporting, setExporting] = useState(false);

  const save = async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    try {
      await setSetting(db, key, value);
    } catch {
      dialogs.notifyError();
    }
  };

  const toggleReminder = async (on: boolean) => {
    if (!on) return save('reminderHour', null);
    // Ask only when the user turns it on; keep it off if they decline.
    if (!(await requestNotificationPermission())) {
      dialogs.notify(t('settings.reminder'), t('settings.reminderDenied'));
      return;
    }
    await save('reminderHour', DEFAULT_REMINDER_HOUR);
  };

  const hint = { color: theme.colors.onSurfaceVariant, opacity: Opacity.secondaryText };
  const reminderOn = settings.reminderHour !== null;

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}>
      <FormSection label={t('settings.language')}>
        <MonoSegmented<LanguageSetting>
          value={settings.language}
          onValueChange={(v) => void save('language', v)}
          options={[
            { value: 'system', label: t('settings.languageSystem') },
            { value: 'ko', label: t('settings.languageKo') },
            { value: 'en', label: t('settings.languageEn') },
          ]}
        />
      </FormSection>

      <ThemeColors
        background={settings.backgroundColor}
        accent={settings.accentColor}
        history={settings.colorHistory}
        onChange={(target, hex) => {
          void save(target === 'background' ? 'backgroundColor' : 'accentColor', hex);
          if (hex) void save('colorHistory', addToColorHistory(settings.colorHistory, hex));
        }}
        onReset={() => {
          void save('backgroundColor', null);
          void save('accentColor', null);
        }}
      />

      <FormSection label={t('settings.weekStart')}>
        <MonoSegmented<WeekStart>
          value={settings.weekStart}
          onValueChange={(v) => void save('weekStart', v)}
          options={[
            { value: 'mon', label: t('settings.monday') },
            { value: 'sun', label: t('settings.sunday') },
          ]}
        />
        <Text variant="bodySmall" style={hint}>
          {t('settings.weekStartHint')}
        </Text>
      </FormSection>

      <View>
        <SettingRow
          title={t('settings.dayStartHour')}
          value={formatHour(settings.dayStartHour, t)}
          onPress={() => setHourPicker('dayStart')}
          accessibilityLabel={`${t('settings.dayStartHour')} ${formatHour(settings.dayStartHour, t)}`}
        />
        <Text variant="bodySmall" style={[styles.hint, hint]}>
          {t('settings.dayStartHourHint')}
        </Text>
      </View>

      <View>
        <SettingRow
          title={t('settings.reminder')}
          description={t('settings.reminderSwitch')}
          right={
            <MonoSwitch
              value={reminderOn}
              onValueChange={(on) => void toggleReminder(on)}
              accessibilityLabel={t('settings.reminder')}
            />
          }
        />
        {settings.reminderHour !== null ? (
          <SettingRow
            title={t('settings.reminderTime')}
            value={formatHour(settings.reminderHour, t)}
            onPress={() => setHourPicker('reminder')}
            accessibilityLabel={`${t('settings.reminderTime')} ${formatHour(settings.reminderHour, t)}`}
          />
        ) : null}
        <Text variant="bodySmall" style={[styles.hint, hint]}>
          {t('settings.reminderHint')}
        </Text>
      </View>

      <SettingRow title={t('settings.autoCheck')} onPress={() => router.push('/auto-check')} />

      <FormSection label={t('settings.data')}>
        <SettingRow
          title={t('settings.exportLogs')}
          disabled={exporting}
          onPress={() => {
            setExporting(true);
            void exportAllLogs().finally(() => setExporting(false));
          }}
        />
        <Text variant="bodySmall" style={hint}>
          {t('settings.exportHint')}
        </Text>
      </FormSection>

      {hourPicker ? (
        <HourPickerDialog
          title={hourPicker === 'reminder' ? t('settings.reminderTime') : undefined}
          value={hourPicker === 'reminder' ? (settings.reminderHour ?? DEFAULT_REMINDER_HOUR) : settings.dayStartHour}
          onDismiss={() => setHourPicker(null)}
          onSelect={(hour) => {
            const which = hourPicker;
            setHourPicker(null);
            void save(which === 'reminder' ? 'reminderHour' : 'dayStartHour', hour);
          }}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: Size.touch,
    paddingVertical: Spacing.sm,
    borderBottomWidth: Border.width,
  },
  hint: { marginTop: Spacing.sm },
  flex: { flex: 1 },
});
