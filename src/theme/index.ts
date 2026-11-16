/**
 * App theme: react-native-paper Material 3, re-colored to a monochrome "ink on paper" palette
 * (light/dark follows the system), plus a matching navigation theme for expo-router's
 * ThemeProvider so headers/tab bar use the same colors.
 * Spacing/radius/sizes live in `src/constants/theme.ts`.
 */
import { DarkTheme, DefaultTheme, type Theme as NavigationTheme } from 'expo-router';
import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

const light = {
  ink: '#111111',
  paper: '#FAFAF8',
  tint: '#F0EFEA',
  muted: '#5F5F5B',
  outline: '#8A8A85',
  rule: '#DEDED9',
} as const;

const dark = {
  ink: '#EDEDEA',
  paper: '#121211',
  tint: '#1F1F1D',
  muted: '#A5A5A0',
  outline: '#6F6F6B',
  rule: '#2E2E2B',
} as const;

function monochrome(base: MD3Theme, p: typeof light | typeof dark): MD3Theme {
  return {
    ...base,
    // Paper multiplies this for buttons (x5) and dialogs (x7): keep corners nearly square.
    roundness: 1,
    colors: {
      ...base.colors,
      primary: p.ink,
      onPrimary: p.paper,
      primaryContainer: p.tint,
      onPrimaryContainer: p.ink,
      secondary: p.muted,
      onSecondary: p.paper,
      secondaryContainer: p.tint,
      onSecondaryContainer: p.ink,
      tertiary: p.muted,
      onTertiary: p.paper,
      tertiaryContainer: p.tint,
      onTertiaryContainer: p.ink,
      background: p.paper,
      onBackground: p.ink,
      surface: p.paper,
      onSurface: p.ink,
      surfaceVariant: p.tint,
      onSurfaceVariant: p.muted,
      outline: p.outline,
      outlineVariant: p.rule,
      inverseSurface: p.ink,
      inverseOnSurface: p.paper,
      inversePrimary: p.paper,
      // No tinted elevation: dialogs and menus stay on paper.
      elevation: {
        level0: 'transparent',
        level1: p.paper,
        level2: p.paper,
        level3: p.paper,
        level4: p.paper,
        level5: p.paper,
      },
    },
  };
}

export const paperLightTheme: MD3Theme = monochrome(MD3LightTheme, light);
export const paperDarkTheme: MD3Theme = monochrome(MD3DarkTheme, dark);

function toNavigationTheme(base: NavigationTheme, paper: MD3Theme): NavigationTheme {
  return {
    ...base,
    dark: paper.dark,
    colors: {
      ...base.colors,
      primary: paper.colors.primary,
      background: paper.colors.background,
      card: paper.colors.surface,
      text: paper.colors.onSurface,
      border: paper.colors.outlineVariant,
      notification: paper.colors.error,
    },
  };
}

export const navigationLightTheme = toNavigationTheme(DefaultTheme, paperLightTheme);
export const navigationDarkTheme = toNavigationTheme(DarkTheme, paperDarkTheme);
