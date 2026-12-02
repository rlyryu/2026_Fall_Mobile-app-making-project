import { useTranslation } from 'react-i18next';
import { Image, StyleSheet } from 'react-native';
import { Dialog, Portal, useTheme } from 'react-native-paper';

import { AppDialog, DialogButtons } from '@/components/common/app-dialog';
import { Border } from '@/constants/theme';

interface Props {
  /** Already formatted date of the photo. */
  title: string;
  uri: string;
  accessibilityLabel: string;
  onDismiss: () => void;
}

/** A proof photo shown large (from a calendar cell in photo view). Mount only while open. */
export function PhotoViewer({ title, uri, accessibilityLabel, onDismiss }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Portal>
      <AppDialog visible onDismiss={onDismiss}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <Image
            source={{ uri }}
            style={[styles.photo, { borderColor: theme.colors.outline }]}
            accessibilityLabel={accessibilityLabel}
          />
        </Dialog.Content>
        <DialogButtons buttons={[{ label: t('common.close'), onPress: onDismiss }]} />
      </AppDialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 1, borderWidth: Border.width },
});
