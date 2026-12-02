import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Dialog, Portal, Text, useTheme } from 'react-native-paper';

import { AppDialog, DialogButtons } from '@/components/common/app-dialog';
import { Border, Size, Weight } from '@/constants/theme';

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const ROW = Size.pickerRow;
const SIDE_ROWS = (Size.pickerRows - 1) / 2;

interface Props {
  value: number;
  onDismiss: () => void;
  onSelect: (hour: number) => void;
  /** Defaults to the day-start-hour title. */
  title?: string;
}

/**
 * Pick an hour (0-23) by scrolling a wheel: the row between the two rules is the selection,
 * rows snap into place, and tapping a row scrolls it to the middle. OK confirms. Mount only
 * while open.
 */
export function HourPickerDialog({ value, onDismiss, onSelect, title }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  // Only `scrollTo` is needed from the ScrollView instance.
  const scroll = useRef<{ scrollTo: (options: { y: number; animated: boolean }) => void } | null>(null);
  const [selected, setSelected] = useState(value);

  const indexAt = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    Math.max(0, Math.min(HOURS.length - 1, Math.round(e.nativeEvent.contentOffset.y / ROW)));

  return (
    <Portal>
      <AppDialog visible onDismiss={onDismiss}>
        <Dialog.Title>{title ?? t('settings.dayStartHour')}</Dialog.Title>
        <Dialog.Content>
          <View style={[styles.wheel, { height: ROW * Size.pickerRows }]}>
            <ScrollView
              ref={(instance) => {
                scroll.current = instance;
              }}
              showsVerticalScrollIndicator={false}
              snapToInterval={ROW}
              decelerationRate="fast"
              scrollEventThrottle={16}
              onLayout={() => scroll.current?.scrollTo({ y: value * ROW, animated: false })}
              onScroll={(e) => setSelected(indexAt(e))}
              contentContainerStyle={{ paddingVertical: ROW * SIDE_ROWS }}>
              {HOURS.map((h) => (
                <Pressable
                  key={h}
                  onPress={() => scroll.current?.scrollTo({ y: h * ROW, animated: true })}
                  accessibilityRole="button"
                  accessibilityLabel={formatHour(h, t)}
                  accessibilityState={{ selected: h === selected }}
                  style={styles.row}>
                  <Text
                    variant={h === selected ? 'titleLarge' : 'bodyLarge'}
                    style={
                      h === selected
                        ? styles.selected
                        : { color: theme.colors.onSurfaceVariant, opacity: Math.max(0.25, 1 - Math.abs(h - selected) * 0.3) }
                    }>
                    {formatHour(h, t)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            {/* Selection band: two ink rules around the middle row. */}
            <View
              pointerEvents="none"
              style={[
                styles.band,
                { top: ROW * SIDE_ROWS, height: ROW, borderColor: theme.colors.onSurface },
              ]}
            />
          </View>
        </Dialog.Content>
        <DialogButtons
          buttons={[
            { label: t('common.cancel'), onPress: onDismiss },
            { label: t('common.ok'), onPress: () => onSelect(selected), primary: true },
          ]}
        />
      </AppDialog>
    </Portal>
  );
}

export function formatHour(hour: number, t: ReturnType<typeof useTranslation>['t']): string {
  return hour === 0 ? t('settings.midnight') : t('settings.hour', { hour });
}

const styles = StyleSheet.create({
  wheel: { overflow: 'hidden' },
  row: { height: ROW, alignItems: 'center', justifyContent: 'center' },
  selected: { fontWeight: Weight.bold },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: Border.width,
    borderBottomWidth: Border.width,
  },
});
