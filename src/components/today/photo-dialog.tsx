import { useTranslation } from 'react-i18next';
import { Image, StyleSheet } from 'react-native';
import { Button, Dialog, Portal, Text, useTheme } from 'react-native-paper';

import { AppDialog, DialogButtons } from '@/components/common/app-dialog';
import { Border, Spacing } from '@/constants/theme';
import type { PhotoSource } from '@/photos/pick';

interface Props {
  habitName: string;
  /** Current photo, if any. */
  uri?: string;
  /** Adding a photo will also check this habit. */
  willCheck: boolean;
  onDismiss: () => void;
  onPick: (source: PhotoSource) => void;
  onRemove: () => void;
}

/** Take or choose a proof photo; shows (and can delete) the current one. Mount only while open. */
export function PhotoDialog({ habitName, uri, willCheck, onDismiss, onPick, onRemove }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Portal>
      <AppDialog visible onDismiss={onDismiss}>
        <Dialog.Title>{habitName}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          {uri ? (
            <Image
              source={{ uri }}
              style={[styles.preview, { borderColor: theme.colors.outline }]}
              accessibilityLabel={t('photo.current', { name: habitName })}
            />
          ) : null}
          <Button mode="outlined" icon="camera-outline" onPress={() => onPick('camera')}>
            {t('photo.take')}
          </Button>
          <Button mode="outlined" icon="image-outline" onPress={() => onPick('library')}>
            {t('photo.choose')}
          </Button>
          {willCheck ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t('photo.checkHint')}
            </Text>
          ) : null}
        </Dialog.Content>
        <DialogButtons
          buttons={[
            ...(uri ? [{ label: t('photo.remove'), onPress: onRemove }] : []),
            { label: t('common.cancel'), onPress: onDismiss },
          ]}
        />
      </AppDialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.sm },
  preview: { width: '100%', aspectRatio: 1, borderWidth: Border.width },
});
