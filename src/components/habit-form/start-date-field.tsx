import { format } from 'date-fns';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';

import { DatePickerDialog } from '@/components/common/date-picker-dialog';
import { FieldBox } from '@/components/common/field-box';
import { useLogicalToday } from '@/hooks/use-logical-today';
import { useSettings } from '@/hooks/use-settings';
import { parseISODate } from '@/lib/date';
import type { ISODate } from '@/lib/types';

interface Props {
  value: ISODate;
  onChange: (date: ISODate) => void;
}

/** Shows the start date and opens the app's own calendar dialog to change it. */
export function StartDateField({ value, onChange }: Props) {
  const { t } = useTranslation();
  const { dateLocale } = useSettings();
  const today = useLogicalToday();
  const [open, setOpen] = useState(false);

  const text = format(parseISODate(value), t('dateFormat.full'), { locale: dateLocale });
  return (
    <>
      <FieldBox
        label={value === today ? `${text} (${t('today.todayBadge')})` : text}
        icon="calendar-blank-outline"
        onPress={() => {
          // The keyboard would otherwise stay up over the dialog.
          Keyboard.dismiss();
          setOpen(true);
        }}
        accessibilityLabel={`${t('habitForm.startDate')} ${text}`}
      />
      {open ? (
        <DatePickerDialog
          value={value}
          today={today}
          onDismiss={() => setOpen(false)}
          onSelect={(date) => {
            setOpen(false);
            onChange(date);
          }}
        />
      ) : null}
    </>
  );
}
