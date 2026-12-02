import { useSQLiteContext } from 'expo-sqlite';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { useDialogs } from '@/components/common/dialogs';
import { listCategories } from '@/db/categories';
import { listAllHabits, listHabitsActiveBetween } from '@/db/habits';
import { listAllLogs, listLogsInRange } from '@/db/logs';
import { shareCsv } from '@/export/share-csv';
import { buildLogsCsv, buildMonthReportCsv } from '@/lib/csv';
import { getMonthRange, type ISOMonth } from '@/lib/date';
import { groupLogsByHabit } from '@/lib/stats';

import { useLogicalToday } from './use-logical-today';
import { useSettings } from './use-settings';

/** "Export as CSV" actions (Settings: all records, Report: one month). Errors show an alert. */
export function useCsvExport() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { weekStart } = useSettings().settings;
  const today = useLogicalToday();
  const dialogs = useDialogs();

  return useMemo(() => {
    const run = async (task: () => Promise<'shared' | 'unavailable'>) => {
      try {
        if ((await task()) === 'unavailable') dialogs.notify(t('settings.exportUnavailable'));
      } catch {
        dialogs.notifyError();
      }
    };

    return {
      exportAllLogs: () =>
        run(async () => {
          const [habits, categories, logs] = await Promise.all([listAllHabits(db), listCategories(db), listAllLogs(db)]);
          const csv = buildLogsCsv(habits, categories, logs, {
            header: [t('csv.date'), t('csv.habit'), t('csv.category'), t('csv.value'), t('csv.unit'), t('csv.source')],
            uncategorized: t('habits.uncategorized'),
            sourceManual: t('csv.sourceManual'),
            sourceAuto: t('csv.sourceAuto'),
          });
          return shareCsv(`habit-records-${today}.csv`, csv, t('csv.shareLogsTitle'));
        }),

      exportMonthReport: (month: ISOMonth) =>
        run(async () => {
          const { start, end } = getMonthRange(month);
          const [habits, categories, logs] = await Promise.all([
            listHabitsActiveBetween(db, start, end),
            listCategories(db),
            listLogsInRange(db, start, end),
          ]);
          // `habits` come in the user's own order, like the report on screen.
          const csv = buildMonthReportCsv(habits, categories, groupLogsByHabit(logs), month, today, weekStart, {
            header: [t('csv.habit'), t('csv.category'), t('csv.done'), t('csv.scheduled'), t('csv.pct')],
            uncategorized: t('habits.uncategorized'),
          });
          return shareCsv(`habit-report-${month}.csv`, csv, t('csv.shareReportTitle'));
        }),
    };
  }, [db, t, today, weekStart, dialogs]);
}
