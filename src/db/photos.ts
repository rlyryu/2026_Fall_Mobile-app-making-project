import type { SQLiteDatabase } from 'expo-sqlite';

import type { ISODate } from '@/lib/types';

import { notifyDbChanged } from './events';

/** habit id -> photo file name, for one date (Home). */
export async function listPhotosOnDate(db: SQLiteDatabase, date: ISODate): Promise<Record<number, string>> {
  const rows = await db.getAllAsync<{ habit_id: number; file_name: string }>(
    'SELECT habit_id, file_name FROM habit_photos WHERE date = ?',
    date,
  );
  return Object.fromEntries(rows.map((r) => [r.habit_id, r.file_name]));
}

/** date -> photo file name, for one habit (detail calendar). */
export async function listPhotosForHabit(db: SQLiteDatabase, habitId: number): Promise<Record<ISODate, string>> {
  const rows = await db.getAllAsync<{ date: string; file_name: string }>(
    'SELECT date, file_name FROM habit_photos WHERE habit_id = ?',
    habitId,
  );
  return Object.fromEntries(rows.map((r) => [r.date, r.file_name]));
}

export async function listPhotoFileNames(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ file_name: string }>('SELECT file_name FROM habit_photos');
  return rows.map((r) => r.file_name);
}

/** Inserts or replaces the photo of (habit, date). */
export async function setPhoto(
  db: SQLiteDatabase,
  habitId: number,
  date: ISODate,
  fileName: string,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO habit_photos (habit_id, date, file_name, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (habit_id, date) DO UPDATE SET
       file_name = excluded.file_name, updated_at = excluded.updated_at`,
    habitId,
    date,
    fileName,
    Date.now(),
  );
  notifyDbChanged();
}

export async function deletePhoto(db: SQLiteDatabase, habitId: number, date: ISODate): Promise<void> {
  await db.runAsync('DELETE FROM habit_photos WHERE habit_id = ? AND date = ?', habitId, date);
  notifyDbChanged();
}
