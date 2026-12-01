import { type ErrorBoundaryProps, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { Button, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';

import { Spacing, Weight } from '@/constants/theme';
import { initDatabase } from '@/db/migrations';
import i18n from '@/i18n';
import { AppServices } from '@/components/app-services';
import { SettingsProvider, useSettings } from '@/hooks/use-settings';
import { createAppTheme } from '@/theme';

// Keep the native splash up until the DB and settings are ready (see SettingsProvider).
SplashScreen.preventAutoHideAsync();

/** Shown if the DB fails to open/migrate. Outside all providers, so it uses plain RN. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);
  return (
    <View style={styles.error}>
      <Text style={styles.errorTitle}>{i18n.t('common.errorTitle')}</Text>
      <Text>{i18n.t('common.errorGeneric')}</Text>
      {__DEV__ ? <Text>{error.message}</Text> : null}
      <Button title={i18n.t('common.retry')} onPress={() => void retry()} />
    </View>
  );
}

/** The navigator, themed from the system setting and the user's chosen colors. */
function ThemedStack() {
  const systemDark = useColorScheme() === 'dark';
  const { accentColor, backgroundColor } = useSettings().settings;
  const theme = useMemo(
    () => createAppTheme({ accent: accentColor, background: backgroundColor, systemDark }),
    [accentColor, backgroundColor, systemDark],
  );

  return (
    <PaperProvider theme={theme.paper}>
      <ThemeProvider value={theme.navigation}>
        {/* A custom background can be dark while the system is light, so don't use "auto". */}
        <StatusBar style={theme.paper.dark ? 'light' : 'dark'} />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="habit/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="habit/[id]/edit" options={{ presentation: 'modal' }} />
        </Stack>
      </ThemeProvider>
    </PaperProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SQLiteProvider databaseName="habit-tracker.db" onInit={initDatabase}>
        <SettingsProvider>
          <AppServices />
          <ThemedStack />
        </SettingsProvider>
      </SQLiteProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  error: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.lg },
  errorTitle: { fontWeight: Weight.bold },
});
