import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { Size, Spacing } from '@/constants/theme';
import type { IntegrationStatus, UnsupportedReason } from '@/integrations';
import type { TranslationKey } from '@/i18n';

export function statusLabelKey(s: IntegrationStatus): TranslationKey {
  switch (s.state) {
    case 'ready':
      return s.simulated ? 'autoCheck.statusSimulated' : 'autoCheck.statusReady';
    case 'needs_permission':
      return 'autoCheck.statusNeedsPermission';
    case 'unavailable':
      return 'autoCheck.statusUnavailable';
    case 'unsupported':
      return 'autoCheck.statusUnsupported';
  }
}

export function unsupportedMessageKey(reason: UnsupportedReason): TranslationKey {
  switch (reason) {
    case 'expo_go':
      return 'autoCheck.unsupportedExpoGo';
    case 'platform':
      return 'autoCheck.unsupportedPlatform';
    case 'not_built':
      return 'autoCheck.unsupportedNotBuilt';
  }
}

const ICON: Record<IntegrationStatus['state'], string> = {
  ready: 'check-circle',
  needs_permission: 'alert-circle-outline',
  unavailable: 'close-circle-outline',
  unsupported: 'minus-circle-outline',
};

/** Icon shape + text, so the state never depends on color alone. */
export function StatusBadge({ title, status }: { title: string; status: IntegrationStatus }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const label = t(statusLabelKey(status));
  const color = status.state === 'ready' ? theme.colors.onSurface : theme.colors.onSurfaceVariant;
  return (
    <View style={styles.row} accessible accessibilityLabel={t('autoCheck.statusA11y', { title, status: label })}>
      <Icon source={ICON[status.state]} size={Size.dayStateMark + Spacing.xs} color={color} />
      <Text variant="labelMedium" style={{ color }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
});
