import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';

import { StatusBadge, unsupportedMessageKey } from '@/components/auto-check/integration-status';
import { SimulationPanel } from '@/components/auto-check/simulation-panel';
import { Border, Opacity, Radius, Spacing } from '@/constants/theme';
import { useIntegrationStatus } from '@/hooks/use-integration-status';
import { getIntegrations, type IntegrationStatus } from '@/integrations';

/** Connection and permission guide for auto checks (Health Connect sleep + usage access). */
export default function AutoCheckScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { statuses, refresh } = useIntegrationStatus();
  const hint = { color: theme.colors.onSurfaceVariant, opacity: Opacity.secondaryText };

  const all = statuses ? [statuses.sleep, statuses.screen] : [];
  const unsupported = all.find(
    (s): s is Extract<IntegrationStatus, { state: 'unsupported' }> => s.state === 'unsupported',
  );
  const simulated = all.some((s) => s.state === 'ready' && s.simulated);

  const card = (title: string, steps: string, status: IntegrationStatus, action: string, onPress: () => void) => (
    <View style={[styles.card, { borderColor: theme.colors.outlineVariant }]}>
      <View style={styles.cardHead}>
        <Text variant="titleSmall" style={styles.flex}>
          {title}
        </Text>
        <StatusBadge title={title} status={status} />
      </View>
      <Text variant="bodySmall" style={hint}>
        {steps}
      </Text>
      {status.state === 'needs_permission' ? (
        <Button mode="outlined" onPress={onPress}>
          {action}
        </Button>
      ) : null}
    </View>
  );

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('autoCheck.title') }} />

      {unsupported || simulated ? (
        <View style={[styles.banner, { borderColor: theme.colors.onSurface }]}>
          <Text variant="bodyMedium">
            {unsupported ? t(unsupportedMessageKey(unsupported.reason)) : t('autoCheck.simulatedBanner')}
          </Text>
        </View>
      ) : null}

      {statuses === undefined ? (
        <ActivityIndicator accessibilityLabel={t('common.loading')} />
      ) : (
        <>
          {card(t('autoCheck.sleepTitle'), t('autoCheck.sleepSteps'), statuses.sleep, t('autoCheck.grant'), () =>
            void getIntegrations().sleep.requestAccess().then(refresh),
          )}
          {card(
            t('autoCheck.screenTitle'),
            t('autoCheck.screenSteps'),
            statuses.screen,
            t('autoCheck.openSettings'),
            // Status is re-checked automatically when the app returns from Settings.
            () => void getIntegrations().screen.requestAccess(),
          )}
          {simulated ? <SimulationPanel /> : null}
        </>
      )}

      <Text variant="bodySmall" style={hint}>
        {t('autoCheck.privacy')}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  banner: { padding: Spacing.md, borderWidth: Border.width, borderStyle: 'dashed', borderRadius: Radius.md },
  card: { borderWidth: Border.width, borderRadius: Radius.md, padding: Spacing.md, gap: Spacing.sm },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  flex: { flex: 1 },
});
