import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Dialog, Portal, Text, useTheme } from 'react-native-paper';

import { AppDialog, DialogButtons } from '@/components/common/app-dialog';
import { Spacing } from '@/constants/theme';

interface Props {
  title: string;
  /** One paragraph per line. */
  lines: readonly string[];
  /** Label of the solid button. */
  confirmLabel: string;
  onConfirm: () => void;
  /** Adds an outlined Cancel button (for questions). Tapping outside also calls it. */
  onCancel?: () => void;
}

/** The app's own message box, used instead of the system alert. Mount only while open. */
export function MessageDialog({ title, lines, confirmLabel, onConfirm, onCancel }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Portal>
      <AppDialog visible onDismiss={onCancel ?? onConfirm}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          {lines.map((line) => (
            <Text key={line} variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {line}
            </Text>
          ))}
        </Dialog.Content>
        <DialogButtons
          buttons={[
            ...(onCancel ? [{ label: t('common.cancel'), onPress: onCancel }] : []),
            { label: confirmLabel, onPress: onConfirm, primary: true },
          ]}
        />
      </AppDialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.xs },
});
