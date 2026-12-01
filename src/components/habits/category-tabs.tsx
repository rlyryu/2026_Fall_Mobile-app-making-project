import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';

import { Border, Spacing, Weight } from '@/constants/theme';

export interface CategoryTab {
  /** Category id; `null` = the "All" tab. */
  id: number | null;
  label: string;
}

interface Props {
  tabs: readonly CategoryTab[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}

/** Text tabs under the Habits title: "All" + one per category. The active tab is bold and underlined. */
export function CategoryTabs({ tabs, selectedId, onSelect }: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.wrap, { borderBottomColor: theme.colors.outlineVariant }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.content}>
        {tabs.map((tab) => {
          const selected = tab.id === selectedId;
          return (
            <TouchableRipple
              key={tab.id ?? 'all'}
              onPress={() => onSelect(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              hitSlop={{ top: Spacing.sm, bottom: Spacing.sm }}>
              <View style={[styles.tab, { borderBottomColor: selected ? theme.colors.onSurface : 'transparent' }]}>
                <Text
                  variant="labelLarge"
                  style={selected ? styles.active : { color: theme.colors.onSurfaceVariant }}>
                  {tab.label}
                </Text>
              </View>
            </TouchableRipple>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderBottomWidth: Border.width },
  content: { paddingHorizontal: Spacing.md, gap: Spacing.lg },
  tab: { paddingVertical: Spacing.sm, borderBottomWidth: 2 },
  active: { fontWeight: Weight.bold },
});
