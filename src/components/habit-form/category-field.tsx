import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Menu, Text, useTheme } from 'react-native-paper';

import { CategoryDialog } from '@/components/common/category-dialog';
import { useDialogs } from '@/components/common/dialogs';
import { FieldBox } from '@/components/common/field-box';
import { Border, Size, Spacing } from '@/constants/theme';
import { createCategory } from '@/db/categories';
import { useCategories } from '@/hooks/use-habits';

interface Props {
  value: number | null;
  onChange: (categoryId: number | null) => void;
}

/** Dropdown ("None" + existing categories) and a "+ New category" link (created inline and selected). */
export function CategoryField({ value, onChange }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const db = useSQLiteContext();
  const categories = useCategories() ?? [];
  const dialogs = useDialogs();
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState(false);

  const nameOf = (c: { emoji: string | null; name: string }) => (c.emoji ? `${c.emoji} ${c.name}` : c.name);
  const selected = categories.find((c) => c.id === value);
  const pick = (id: number | null) => {
    setOpen(false);
    onChange(id);
  };

  return (
    <View style={styles.wrap}>
      <Menu
        visible={open}
        onDismiss={() => setOpen(false)}
        anchorPosition="bottom"
        // Flat, outlined box (no system-like shadow).
        elevation={0}
        contentStyle={{ borderWidth: Border.width, borderColor: theme.colors.outline }}
        anchor={
          <FieldBox
            label={selected ? nameOf(selected) : t('habitForm.noCategory')}
            icon="chevron-down"
            onPress={() => setOpen(true)}
            accessibilityLabel={`${t('habitForm.category')} ${selected ? nameOf(selected) : t('habitForm.noCategory')}`}
          />
        }>
        <Menu.Item
          title={t('habitForm.noCategory')}
          trailingIcon={value === null ? 'check' : undefined}
          onPress={() => pick(null)}
        />
        {categories.map((c) => (
          <Menu.Item
            key={c.id}
            title={nameOf(c)}
            trailingIcon={c.id === value ? 'check' : undefined}
            onPress={() => pick(c.id)}
          />
        ))}
      </Menu>

      <Pressable onPress={() => setCreating(true)} accessibilityRole="button" style={styles.newRow}>
        <Icon source="plus" size={Size.checkMark * 0.75} color={theme.colors.onSurface} />
        <Text variant="bodyMedium">{t('habitForm.newCategory')}</Text>
      </Pressable>

      {creating ? (
        <CategoryDialog
          title={t('habitForm.newCategory')}
          confirmLabel={t('common.add')}
          onDismiss={() => setCreating(false)}
          onConfirm={async (name, emoji) => {
            setCreating(false);
            try {
              onChange(await createCategory(db, name, emoji));
            } catch {
              dialogs.notifyError();
            }
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs },
  newRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, minHeight: Size.touch - Spacing.sm },
});
