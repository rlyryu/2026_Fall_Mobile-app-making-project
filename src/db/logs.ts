import type { SQLiteDatabase } from 'expo-sqlite';

import type { HabitLog, ISODate } from '@/lib/types';

import { notifyDbChanged } from './events';
import { type HabitLogRow, rowToHabitLog } from './mappers';

/** Logs with `from <= date <= to`. */
export async function listLogsInRange(
  db: SQLiteDatabase,
  from: ISODate,
  to: ISODate,
): Promise<HabitLog[]> {
  const rows = await db.getAllAsync<HabitLogRow>(
    'SELECT * FROM habit_logs WHERE date BETWEEN ? AND ? ORDER BY date',
    from,
    to,
  );
  return rows.map(rowToHabitLog);
}

/** Every log (for CSV export), oldest first. */
export async function listAllLogs(db: SQLiteDatabase): Promise<HabitLog[]> {
  const rows = await db.getAllAsync<HabitLogRow>('SELECT * FROM habit_logs ORDER BY date, habit_id');
  return rows.map(rowToHabitLog);
}

/** Every log of one habit (for streaks and history on the detail screen). */
export async function listLogsForHabit(db: SQLiteDatabase, habitId: number): Promise<HabitLog[]> {
  const rows = await db.getAllAsync<HabitLogRow>(
    'SELECT * FROM habit_logs WHERE habit_id = ? ORDER BY date',
    habitId,
  );
  return rows.map(rowToHabitLog);
}

/** Inserts or replaces the manual record for (habit, date). */
export async function setLogValue(
  db: SQLiteDatabase,
  habitId: number,
  date: ISODate,
  value: number,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO habit_logs (habit_id, date, value, source, updated_at)
     VALUES (?, ?, ?, 'manual', ?)
     ON CONFLICT (habit_id, date) DO UPDATE SET
       value = excluded.value, source = 'manual', updated_at = excluded.updated_at`,
    habitId,
    date,
    value,
    Date.now(),
  );
  notifyDbChanged();
}

/**
 * Writes an auto-check result (source = 'auto'). Never overwrites a manual record: if the user
 * already checked or unchecked that day by hand, the manual row wins and nothing changes.
 * Returns whether a row was written.
 */
export async function setAutoLog(
  db: SQLiteDatabase,
  habitId: number,
  date: ISODate,
  value: number,
): Promise<boolean> {
  const result = await db.runAsync(
    `INSERT INTO habit_logs (habit_id, date, value, source, updated_at)
     VALUES (?, ?, ?, 'auto', ?)
     ON CONFLICT (habit_id, date) DO UPDATE SET
       value = excluded.value, updated_at = excluded.updated_at
     WHERE habit_logs.source = 'auto'`,
    habitId,
    date,
    value,
    Date.now(),
  );
  if (result.changes > 0) notifyDbChanged();
  return result.changes > 0;
}

/** Removes only the auto-check records of `date` (manual records are kept). Used by the demo panel. */
export async function deleteAutoLogs(db: SQLiteDatabase, date: ISODate): Promise<void> {
  await db.runAsync("DELETE FROM habit_logs WHERE date = ? AND source = 'auto'", date);
  notifyDbChanged();
}

/** Removes the record for (habit, date), returning it to "unrecorded". */
export async function deleteLog(db: SQLiteDatabase, habitId: number, date: ISODate): Promise<void> {
  await db.runAsync('DELETE FROM habit_logs WHERE habit_id = ? AND date = ?', habitId, date);
  notifyDbChanged();
}
