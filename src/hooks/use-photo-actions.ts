import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { setLogValue } from '@/db/logs';
import { deletePhoto, listPhotosOnDate, setPhoto } from '@/db/photos';
import type { TodayItem } from '@/lib/today';
import type { ISODate } from '@/lib/types';
import { pickPhoto, type PhotoSource } from '@/photos/pick';
import { deletePhotoFile, savePhotoFile } from '@/photos/store';

import { useDbQuery } from './use-db-query';

/** Proof photos of the Home screen's date: what is there, plus add / remove. */
export function usePhotos(date: ISODate) {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const query = useCallback(
    (database: Parameters<typeof listPhotosOnDate>[0]) => listPhotosOnDate(database, date),
    [date],
  );
  const photos = useDbQuery(query).data;

  const actions = useMemo(
    () => ({
      /**
       * Adds or replaces the photo. A photo is proof of doing it, so a check habit that isn't
       * done yet is checked as well; quantity values are left alone.
       */
      attach: async (item: TodayItem, source: PhotoSource, previous?: string) => {
        try {
          const picked = await pickPhoto(source);
          if (picked.status === 'denied') {
            Alert.alert(t('photo.title'), t('photo.cameraDenied'));
            return;
          }
          if (picked.status === 'canceled') return;
          const name = await savePhotoFile(picked.uri, item.habit.id, date);
          await setPhoto(db, item.habit.id, date, name);
          if (previous) deletePhotoFile(previous);
          if (item.habit.type === 'check' && (item.value === null || item.value < 1)) {
            await setLogValue(db, item.habit.id, date, 1);
          }
        } catch {
          Alert.alert(t('common.errorTitle'), t('photo.failed'));
        }
      },

      remove: async (habitId: number, fileName: string) => {
        try {
          await deletePhoto(db, habitId, date);
          deletePhotoFile(fileName);
        } catch {
          Alert.alert(t('common.errorTitle'), t('common.errorGeneric'));
        }
      },
    }),
    [db, date, t],
  );

  return { photos, ...actions };
}
