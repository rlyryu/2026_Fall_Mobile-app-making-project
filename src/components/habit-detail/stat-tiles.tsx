import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { Border, Spacing } from '@/constants/theme';

export interface StatTile {
  label: string;
  /** Already formatted, e.g. "79" or "—". */
  value: string;
  /** e.g. "%" or "일". */
  unit?: string;
}

interface Props {
  tiles: readonly StatTile[];
}

/** Three-ish figures in a row, separated by hairlines (this month / current streak / best). */
export function StatTiles({ tiles }: Props) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.row,
        { borderTopColor: theme.colors.outlineVariant, borderBottomColor: theme.colors.outlineVariant },
      ]}>
      {tiles.map((tile, i) => (
        <View
          key={tile.label}
          accessible
          accessibilityLabel={`${tile.label} ${tile.value}${tile.unit ?? ''}`}
          style={[
            styles.tile,
            i > 0 && { borderLeftWidth: Border.width, borderLeftColor: theme.colors.outlineVariant, paddingLeft: Spacing.md },
          ]}>
          <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {tile.label}
          </Text>
          <View style={styles.valueRow}>
            <Text variant="headlineSmall" style={styles.value}>
              {tile.value}
            </Text>
            {tile.unit ? (
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {tile.unit}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderTopWidth: Border.width,
    borderBottomWidth: Border.width,
  },
  tile: { flex: 1, gap: Spacing.xs / 2 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  value: { fontWeight: '700' },
});
