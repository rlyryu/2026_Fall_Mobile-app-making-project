import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';

import { ProgressBar } from '@/components/common/progress-bar';
import { Size, Spacing } from '@/constants/theme';
import type { Rate } from '@/lib/stats';

interface Props {
  /** Period label, e.g. "November 2026". */
  label: string;
  prevLabel: string;
  nextLabel: string;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  rate: Rate | undefined;
  /** Trailing control beside the headline rate (share). */
  action?: ReactNode;
}

/** Month navigation, then the month's completion: "80%  57 / 71 done" over a thin bar. */
export function ReportHeader({ label, prevLabel, nextLabel, canGoNext, onPrev, onNext, rate, action }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const pctText = !rate || rate.pct === null ? t('report.rateNone') : t('report.rate', { pct: rate.pct });
  const detail = rate ? t('report.doneCount', { done: rate.done, scheduled: rate.scheduled }) : '';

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
      <View style={styles.summaryRow}>
        <View style={styles.summary} accessible accessibilityLabel={`${pctText}, ${detail}`}>
          <View style={styles.summaryCount}>
            <Text variant="headlineSmall">{pctText}</Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {detail}
            </Text>
          </View>
          <ProgressBar ratio={rate?.pct == null ? 0 : rate.pct / 100} color={theme.colors.onSurface} />
        </View>
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // IconButton has a default margin of 6; the design puts the 48px buttons 4px from the edge.
  nav: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xs },
  label: { flex: 1, textAlign: 'center' },
  icon: { width: Size.touch, height: Size.touch, margin: 0 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: Spacing.md, paddingRight: Spacing.xs },
  summary: { flex: 1, paddingBottom: Spacing.md, gap: Spacing.tight },
  summaryCount: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm },
});
