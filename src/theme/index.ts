/**
 * App theme: react-native-paper Material 3, re-colored to a two-color "ink on paper" palette,
 * plus a matching navigation theme for expo-router's ThemeProvider so headers/tab bar use the
 * same colors. By default it is monochrome and follows the system's light/dark setting; the
 * user can choose the background and accent (see `src/lib/palette.ts`).
 * Spacing/radius/sizes live in `src/constants/theme.ts`.
 */
import { DarkTheme, DefaultTheme, type Theme as NavigationTheme } from 'expo-router';
import { MD3DarkTheme, MD3LightTheme, type MD3Theme, type MD3TypescaleKey } from 'react-native-paper';

import { Opacity, Type } from '@/constants/theme';
import { withAlpha } from '@/lib/colors';
import { buildPalette, type Palette, type PaletteChoice } from '@/lib/palette';

type TypeStyle = (typeof Type)[keyof typeof Type];

/** Paper variant = Figma text style (see `Type`); keeps Paper's font family. */
function withType(base: MD3Theme['fonts'], key: `${MD3TypescaleKey}`, s: TypeStyle) {
  return { ...base[key as MD3TypescaleKey], fontSize: s.size, lineHeight: s.line, fontWeight: s.weight, letterSpacing: s.tracking };
}

function typography(f: MD3Theme['fonts']): MD3Theme['fonts'] {
  return {
    ...f,
    headlineSmall: withType(f, 'headlineSmall', Type.display),
    titleLarge: withType(f, 'titleLarge', Type.heading),
    titleMedium: withType(f, 'titleMedium', Type.title),
    titleSmall: withType(f, 'titleSmall', Type.bodyStrong),
    labelLarge: withType(f, 'labelLarge', Type.body),
    labelMedium: withType(f, 'labelMedium', Type.label),
    labelSmall: withType(f, 'labelSmall', Type.label),
    bodyLarge: withType(f, 'bodyLarge', Type.name),
    bodyMedium: withType(f, 'bodyMedium', Type.body),
    bodySmall: withType(f, 'bodySmall', Type.body),
  };
}

function toPaperTheme(base: MD3Theme, p: Palette): MD3Theme {
  return {
    ...base,
    // Paper multiplies this for buttons (x5), segments (x5) and dialogs (x7): 0 = square corners.
    roundness: 0,
    fonts: typography(base.fonts),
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
      onSurfaceDisabled: withAlpha(p.ink, Opacity.disabled),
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

export function createAppTheme(choice: PaletteChoice): { paper: MD3Theme; navigation: NavigationTheme } {
  const { palette, dark } = buildPalette(choice);
  const paper = toPaperTheme(dark ? MD3DarkTheme : MD3LightTheme, palette);
  return { paper, navigation: toNavigationTheme(dark ? DarkTheme : DefaultTheme, paper) };
}
