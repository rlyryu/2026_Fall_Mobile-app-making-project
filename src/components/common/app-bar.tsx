import type { NativeStackHeaderProps } from 'expo-router';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Size, Spacing } from '@/constants/theme';

interface AppBarProps {
  title?: string;
  /** Left control, usually a `BackButton`. */
  left?: ReactNode;
  right?: ReactNode;
}

/** The design's top row: flat (no shadow or line), icon, optional title, trailing action. */
export function AppBar({ title, left, right }: AppBarProps) {
  return (
    <View style={styles.bar}>
      {left}
      <Text
        variant="titleMedium"
        numberOfLines={1}
        style={[styles.title, left ? null : styles.titleAlone]}
        accessibilityRole={title ? 'header' : undefined}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function AppBarButton({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return <IconButton icon={icon} size={Size.appBarIcon} onPress={onPress} accessibilityLabel={label} style={styles.button} />;
}

export function BackButton() {
  const { t } = useTranslation();
  return <AppBarButton icon="chevron-left" label={t('common.back')} onPress={() => router.back()} />;
}

/**
 * Header of every pushed screen (set once on the root Stack), so none of them shows the
 * platform's header bar. Honors a screen's `title`, `headerLeft` and `headerRight`.
 */
export function StackHeader({ options, back }: NativeStackHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const canGoBack = !!back;
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: theme.colors.background }}>
      <AppBar
        title={options.title}
        left={options.headerLeft ? options.headerLeft({ canGoBack }) : canGoBack ? <BackButton /> : undefined}
        right={options.headerRight?.({ canGoBack })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: Size.touch, paddingHorizontal: Spacing.xs },
  title: { flex: 1 },
  titleAlone: { paddingLeft: Spacing.md - Spacing.xs },
  button: { width: Size.touch, height: Size.touch, margin: 0 },
});
