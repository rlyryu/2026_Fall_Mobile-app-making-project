import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Dialog, HelperText, Portal, Text, TextInput, TouchableRipple, useTheme } from 'react-native-paper';

import { AppDialog, DialogButtons } from '@/components/common/app-dialog';
import { Border, Radius, Size, Spacing, Type } from '@/constants/theme';
import { CATEGORY_EMOJIS, DEFAULT_CATEGORY_EMOJI } from '@/lib/category-emoji';
import { MAX_NAME_LENGTH } from '@/lib/validation';

interface Props {
  title: string;
  initialName?: string;
  /** `undefined` = a sensible default for a new category; `null` = no emoji. */
  initialEmoji?: string | null;
  confirmLabel: string;
  onDismiss: () => void;
  /** Receives the trimmed, non-empty name and the chosen emoji (or null). */
  onConfirm: (name: string, emoji: string | null) => void;
}

/**
 * Name + emoji for a category (new / edit). Mount only while open: state is initialised on mount.
 * Uncontrolled transforms are avoided so Korean IME composition works normally.
 */
export function CategoryDialog({
  title,
  initialName = '',
  initialEmoji = DEFAULT_CATEGORY_EMOJI,
  confirmLabel,
  onDismiss,
  onConfirm,
}: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [name, setName] = useState(initialName);
  const [emoji, setEmoji] = useState<string | null>(initialEmoji);
  const [tried, setTried] = useState(false);
  const empty = name.trim().length === 0;

  const confirm = () => {
    if (empty) {
      setTried(true);
      return;
    }
    onConfirm(name.trim(), emoji);
  };

  const options: (string | null)[] = [...CATEGORY_EMOJIS, null];

  return (
    <Portal>
      <AppDialog visible onDismiss={onDismiss}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <TextInput
            mode="outlined"
            label={t('categories.nameLabel')}
            value={name}
            onChangeText={setName}
            maxLength={MAX_NAME_LENGTH}
            autoFocus
            onSubmitEditing={confirm}
            error={tried && empty}
          />
          <HelperText type="error" visible={tried && empty}>
            {t('categories.nameRequired')}
          </HelperText>
          <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {t('categories.emojiLabel')}
          </Text>
          <View style={styles.emojis}>
            {options.map((e) => {
              const selected = e === emoji;
              return (
                <TouchableRipple
                  key={e ?? 'none'}
                  onPress={() => setEmoji(e)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={e ?? t('categories.noEmoji')}
                  style={[
                    styles.chip,
                    {
                      borderColor: selected ? theme.colors.onSurface : theme.colors.outlineVariant,
                      backgroundColor: selected ? theme.colors.surfaceVariant : undefined,
                    },
                  ]}>
                  <Text style={styles.emoji}>{e ?? '–'}</Text>
                </TouchableRipple>
              );
            })}
          </View>
        </Dialog.Content>
        <DialogButtons
          buttons={[
            { label: t('common.cancel'), onPress: onDismiss },
            { label: confirmLabel, onPress: confirm, primary: true },
          ]}
        />
      </AppDialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  emojis: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingTop: Spacing.sm },
  chip: {
    width: Size.touch - Spacing.sm,
    height: Size.touch - Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: Border.width,
    borderRadius: Radius.sm,
  },
  emoji: { fontSize: Type.emoji.size, lineHeight: Type.emoji.line },
});
