import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';

import { ProgressBar } from '@/components/common/progress-bar';
import { Border, Opacity, Size, Spacing } from '@/constants/theme';
import { type ReportRates, primaryRate } from '@/lib/calendar';
import type { Rate } from '@/lib/stats';

interface Props {
  /** `month`: one headline rate (big %, "done / scheduled", bar). `week`: labelled rate lines. */
  variant: 'month' | 'week';
  /** Period label, e.g. "November 2026" or "Nov 8 – Nov 14". */
  label: string;
  prevLabel: string;
  nextLabel: string;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  rates: ReportRates | undefined;
  /** Rendered between the period navigation and the rates (monthly/weekly switch + share). */
  toggle?: ReactNode;
}

/** Period navigation, the monthly/weekly switch row, then the period's completion. */
export function ReportHeader({ variant, label, prevLabel, nextLabel, canGoNext, onPrev, onNext, rates, toggle }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View>
      <View style={styles.nav}>
        <IconButton icon="chevron-left" onPress={onPrev} accessibilityLabel={prevLabel} style={styles.icon} />
        <Text variant="titleMedium" style={styles.label} accessibilityRole="header">
          {label}
        </Text>
        <IconButton
          icon="chevron-right"
          onPress={onNext}
          disabled={!canGoNext}
          accessibilityLabel={nextLabel}
          style={styles.icon}
        />
      </View>
      {toggle}
      {rates && variant === 'month' ? <Summary rate={primaryRate(rates)} /> : null}
      {rates && variant === 'week' ? (
        <View style={[styles.lines, { borderBottomColor: theme.colors.outlineVariant }]}>
          {rates.hasDaily ? (
            <RateLine label={t('report.dailyRate')} rate={rates.daily} detailKey="report.rateDays" />
          ) : null}
          {rates.hasWeekly ? (
            <RateLine label={t('report.weeklyRate')} rate={rates.weekly} detailKey="report.rateWeeks" />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Month headline: "80%  57 / 71 done" over a thin bar. */
function Summary({ rate }: { rate: Rate }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const pctText = rate.pct === null ? t('report.rateNone') : t('report.rate', { pct: rate.pct });
  const detail = t('report.doneCount', { done: rate.done, scheduled: rate.scheduled });

  return (
    <View
      style={styles.summary}
      accessible
      accessibilityLabel={`${pctText}, ${detail}`}>
      <View style={styles.summaryCount}>
        <Text variant="headlineSmall">{pctText}</Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {detail}
        </Text>
      </View>
      <ProgressBar ratio={rate.pct === null ? 0 : rate.pct / 100} color={theme.colors.onSurface} />
    </View>
  );
}

function RateLine({
  label,
  rate,
  detailKey,
}: {
  label: string;
  rate: Rate;
  detailKey: 'report.rateDays' | 'report.rateWeeks';
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const pctText = rate.pct === null ? t('report.rateNone') : t('report.rate', { pct: rate.pct });
  const detail = t(detailKey, { done: rate.done, scheduled: rate.scheduled });

  return (
    <View
      style={styles.rateLine}
      accessible
      accessibilityLabel={t('report.rateA11y', { label, pct: pctText, detail })}>
      <View style={styles.rateText}>
        <Text variant="bodySmall" style={styles.rateLabel}>
          {label}
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, opacity: Opacity.secondaryText }}>
          {detail}
        </Text>
        <Text variant="labelLarge" style={styles.pct}>
          {pctText}
        </Text>
      </View>
      <ProgressBar ratio={rate.pct === null ? 0 : rate.pct / 100} color={theme.colors.onSurface} />
    </View>
  );
}

const styles = StyleSheet.create({
  // IconButton has a default margin of 6; the design puts the 48px buttons 4px from the edge.
  nav: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xs },
  label: { flex: 1, textAlign: 'center' },
  icon: { width: Size.touch, height: Size.touch, margin: 0 },
  summary: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.md, gap: Spacing.tight },
  summaryCount: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm },
  lines: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
    borderBottomWidth: Border.width,
  },
  rateLine: { gap: Spacing.xs },
  rateText: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm },
  rateLabel: { flex: 1 },
  pct: { minWidth: Size.pctColumn, textAlign: 'right' },
});
