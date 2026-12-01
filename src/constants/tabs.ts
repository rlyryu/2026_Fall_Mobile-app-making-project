import type { TranslationKey } from '@/i18n';

export interface TabDef {
  /** Route file name inside `src/app/(tabs)/`. */
  name: string;
  titleKey: TranslationKey;
  /** Tab header bar. Today and Month draw their own top row instead. */
  header: boolean;
}

/**
 * Bottom tabs, in order (text-only, like the design). To add a tab: create
 * `src/app/(tabs)/<name>.tsx` and add one entry here (plus its i18n title key).
 */
export const TABS: readonly TabDef[] = [
  { name: 'index', titleKey: 'tabs.home', header: false },
  { name: 'report', titleKey: 'tabs.report', header: false },
  { name: 'habits', titleKey: 'tabs.habits', header: true },
  { name: 'settings', titleKey: 'tabs.settings', header: true },
];
