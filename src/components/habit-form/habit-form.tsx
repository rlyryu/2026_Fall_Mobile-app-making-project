import { router, Stack } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text, TextInput, useTheme } from 'react-native-paper';

import { AppBarButton } from '@/components/common/app-bar';
import { useDialogs } from '@/components/common/dialogs';
import { MessageDialog } from '@/components/common/message-dialog';
import { Border, Spacing } from '@/constants/theme';
import { useSettings } from '@/hooks/use-settings';
import type { GoalDirection, HabitType, IsoWeekday, RecurrenceType } from '@/lib/types';
import {
  type HabitDraft,
  type HabitFieldError,
  type HabitInput,
  hasErrors,
  MAX_NAME_LENGTH,
  maxWeeklyGoal,
  normalizeHabitDraft,
  validateHabitDraft,
} from '@/lib/validation';
import { orderedWeekdays } from '@/lib/week';

import { AutoCheckField } from './auto-check-field';
import { CategoryField } from './category-field';
import { ChoiceChips } from './choice-chips';
import { FormSection } from '@/components/common/form-section';
import { MonoSegmented } from '@/components/common/mono-segmented';
import { StartDateField } from './start-date-field';

interface Props {
  /** Header title. */
  title: string;
  initial: HabitDraft;
  /** Persist the habit (and navigate away). Throwing shows a generic error. */
  onSubmit: (input: HabitInput) => Promise<void>;
  /** Extra content at the bottom (e.g. the Archive button when editing). */
  footer?: ReactNode;
}

/** The form label shown before each error in the "can't save" dialog. */
const FIELD_LABEL = {
  name: 'habitForm.name',
  goalValue: 'habitForm.goalValue',
  daysOfWeek: 'habitForm.recurrence',
  weeklyGoal: 'habitForm.weeklyGoal',
  color: null,
  startDate: 'habitForm.startDate',
  autoRule: 'habitForm.autoCheck',
} as const;

/** Add/edit form shared by `habit/new` and `habit/[id]/edit`. */
export function HabitForm({ title, initial, onSubmit, footer }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { weekStart } = useSettings().settings;
  const dialogs = useDialogs();

  const [draft, setDraft] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showProblems, setShowProblems] = useState(false);

  const errors = validateHabitDraft(draft);
  const errorText = (e: HabitFieldError | undefined) =>
    submitted && e ? t(`validation.${e}`) : undefined;

  const set = <K extends keyof HabitDraft>(key: K, value: HabitDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  // A weekly goal can't exceed the days the habit is scheduled on, so it follows them down.
  const withGoalInRange = (d: HabitDraft): HabitDraft => {
    const max = maxWeeklyGoal(d);
    return d.weeklyGoal !== null && max > 0 && d.weeklyGoal > max ? { ...d, weeklyGoal: max } : d;
  };

  const toggleDay = (day: IsoWeekday) =>
    setDraft((d) =>
      withGoalInRange({
        ...d,
        daysOfWeek: d.daysOfWeek.includes(day)
          ? d.daysOfWeek.filter((x) => x !== day)
          : [...d.daysOfWeek, day],
      }),
    );

  // What stops the save, as "Field: message": the inline messages may be scrolled out of sight.
  const problems = (Object.keys(errors) as (keyof typeof errors)[]).map((field) => {
    const message = t(`validation.${errors[field]!}`);
    const label = FIELD_LABEL[field];
    return label ? `${t(label)}: ${message}` : message;
  });

  const save = async () => {
    setSubmitted(true);
    if (saving) return;
    if (hasErrors(errors)) {
      Keyboard.dismiss();
      setShowProblems(true);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(normalizeHabitDraft(draft));
    } catch {
      setSaving(false);
      dialogs.notifyError();
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title,
          headerLeft: () => <AppBarButton icon="close" label={t('common.cancel')} onPress={() => router.back()} />,
        }}
      />
      <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        {/* Name */}
        <FormSection label={t('habitForm.name')} error={errorText(errors.name)}>
          <TextInput
            mode="outlined"
            dense
            placeholder={t('habitForm.namePlaceholder')}
            accessibilityLabel={t('habitForm.name')}
            value={draft.name}
            onChangeText={(v) => set('name', v)}
            maxLength={MAX_NAME_LENGTH}
            error={!!errorText(errors.name)}
            outlineColor={theme.colors.outline}
            activeOutlineColor={theme.colors.onSurface}
          />
        </FormSection>

        {/* Type */}
        <FormSection label={t('habitForm.type')}>
          <MonoSegmented<HabitType>
            value={draft.type}
            onValueChange={(v) => set('type', v)}
            options={[
              { value: 'check', label: t('habitForm.typeCheck') },
              { value: 'quantity', label: t('habitForm.typeQuantity') },
            ]}
          />
        </FormSection>

        {draft.type === 'quantity' ? (
          <>
            <FormSection label={t('habitForm.goalValue')} error={errorText(errors.goalValue)}>
              <View style={styles.inline}>
                <TextInput
                  mode="outlined"
                  dense
                  accessibilityLabel={t('habitForm.goalValue')}
                  value={draft.goalValueText}
                  onChangeText={(v) => set('goalValueText', v)}
                  inputMode="decimal"
                  error={!!errorText(errors.goalValue)}
                  outlineColor={theme.colors.outline}
                  activeOutlineColor={theme.colors.onSurface}
                  style={styles.flex}
                />
                <TextInput
                  mode="outlined"
                  dense
                  accessibilityLabel={t('habitForm.unit')}
                  placeholder={t('habitForm.unit')}
                  value={draft.unit}
                  onChangeText={(v) => set('unit', v)}
                  maxLength={10}
                  outlineColor={theme.colors.outline}
                  activeOutlineColor={theme.colors.onSurface}
                  style={styles.flex}
                />
              </View>
            </FormSection>
            <FormSection label={t('habitForm.direction')}>
              <MonoSegmented<GoalDirection>
                value={draft.goalDirection}
                onValueChange={(v) => set('goalDirection', v)}
                options={[
                  { value: 'at_least', label: t('habitForm.atLeast') },
                  { value: 'at_most', label: t('habitForm.atMost') },
                ]}
              />
            </FormSection>
          </>
        ) : null}

        {/* Recurrence */}
        <FormSection
          label={t('habitForm.recurrence')}
          error={errorText(errors.daysOfWeek)}>
          <MonoSegmented<RecurrenceType>
            value={draft.recurrenceType}
            onValueChange={(v) => setDraft((d) => withGoalInRange({ ...d, recurrenceType: v }))}
            options={[
              { value: 'daily', label: t('habitForm.daily') },
              { value: 'weekdays', label: t('habitForm.weekdays') },
            ]}
          />
          {draft.recurrenceType === 'weekdays' ? (
            <>
              <ChoiceChips<IsoWeekday>
                options={orderedWeekdays(weekStart).map((d) => ({
                  value: d,
                  label: t(`weekday.${d}`),
                  accessibilityLabel: t(`weekdayLong.${d}`),
                }))}
                isSelected={(d) => draft.daysOfWeek.includes(d)}
                onPress={toggleDay}
                fill
              />
              <MonoSegmented<'1' | '2'>
                value={String(draft.recurrenceInterval) as '1' | '2'}
                onValueChange={(v) => set('recurrenceInterval', v === '2' ? 2 : 1)}
                options={[
                  { value: '1', label: t('habitForm.everyWeek') },
                  { value: '2', label: t('habitForm.everyOtherWeek') },
                ]}
              />
            </>
          ) : null}
        </FormSection>

        {/* Weekly goal: optional, judged apart from the day-by-day rate. 0 = none. */}
        <FormSection label={t('habitForm.weeklyGoal')} error={errorText(errors.weeklyGoal)}>
          <ChoiceChips<number>
            options={Array.from({ length: maxWeeklyGoal(draft) + 1 }, (_, n) => ({
              value: n,
              label: n === 0 ? t('habitForm.weeklyGoalNone') : String(n),
              accessibilityLabel: n === 0 ? t('habitForm.weeklyGoalNone') : t('habitForm.timesPerWeek', { count: n }),
            }))}
            isSelected={(n) => (draft.weeklyGoal ?? 0) === n}
            onPress={(n) => set('weeklyGoal', n === 0 ? null : n)}
            fill
          />
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {t('habitForm.weeklyGoalHint')}
          </Text>
        </FormSection>

        <FormSection label={t('habitForm.category')}>
          <CategoryField value={draft.categoryId} onChange={(id) => set('categoryId', id)} />
        </FormSection>

        <FormSection label={t('habitForm.startDate')} error={errorText(errors.startDate)}>
          <StartDateField value={draft.startDate} onChange={(d) => set('startDate', d)} />
        </FormSection>

        {/* Auto check: check habits only (normalize drops the rule for quantity habits). */}
        {draft.type === 'check' ? (
          <FormSection label={t('habitForm.autoCheck')} error={errorText(errors.autoRule)}>
            <AutoCheckField value={draft.autoRule} onChange={(rule) => set('autoRule', rule)} />
          </FormSection>
        ) : null}

        {footer}
      </ScrollView>
      <View style={[styles.actions, { borderTopColor: theme.colors.outlineVariant }]}>
        <Button mode="contained" onPress={save} disabled={saving}>
          {t('common.save')}
        </Button>
      </View>
      </View>

      {showProblems ? (
        <MessageDialog
          title={t('habitForm.cannotSave')}
          lines={problems}
          confirmLabel={t('common.ok')}
          onConfirm={() => setShowProblems(false)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.lg, paddingBottom: Spacing.xl },
  actions: { padding: Spacing.md, borderTopWidth: Border.width },
  inline: { flexDirection: 'row', gap: Spacing.sm },
  flex: { flex: 1 },
});
