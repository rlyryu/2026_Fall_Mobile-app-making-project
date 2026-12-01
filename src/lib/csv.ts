/**
 * CSV building for "export / share". Pure: the caller supplies localized labels and data,
 * writes the string to a file and opens the share sheet.
 * Only habit records are exported (never sleep or screen data).
 */
import { getRate, type LogsByHabit } from './stats';
import { getMonthRange, type ISOMonth } from './date';
import type { Category, Habit, HabitLog, WeekStart, ISODate } from './types';

export type CsvCell = string | number | null | undefined;

/** Excel needs a BOM to open UTF-8 (Korean) correctly. */
export const CSV_BOM = '﻿';

/**
 * One cell, RFC 4180 style: quoted when it contains a comma, quote or line break.
 * Text that a spreadsheet would run as a formula (= + - @ at the start) gets a leading `'`.
 */
export function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let s = value;
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Rows -> CSV text (CRLF line ends, with BOM). */
export function toCsv(rows: readonly (readonly CsvCell[])[]): string {
  return CSV_BOM + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export interface LogsCsvLabels {
  header: [date: string, habit: string, category: string, value: string, unit: string, source: string];
  uncategorized: string;
  sourceManual: string;
  sourceAuto: string;
}

/** Every log, oldest first, one row per (habit, date). Logs of deleted habits can't exist (cascade). */
export function buildLogsCsv(
  habits: readonly Habit[],
  categories: readonly Category[],
  logs: readonly HabitLog[],
  labels: LogsCsvLabels,
): string {
  const habitById = new Map(habits.map((h) => [h.id, h]));
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const rows = [...logs]
    .sort((a, b) => (a.date === b.date ? a.habitId - b.habitId : a.date < b.date ? -1 : 1))
    .flatMap((l) => {
      const h = habitById.get(l.habitId);
      if (!h) return [];
      return [
        [
          l.date,
          h.name,
          h.categoryId === null ? labels.uncategorized : (categoryName.get(h.categoryId) ?? labels.uncategorized),
          l.value,
          h.unit ?? '',
          l.source === 'auto' ? labels.sourceAuto : labels.sourceManual,
        ],
      ];
    });
  return toCsv([labels.header, ...rows]);
}

export interface MonthReportCsvLabels {
  header: [habit: string, category: string, unit: string, done: string, scheduled: string, pct: string];
  uncategorized: string;
  unitDays: string;
  unitWeeks: string;
}

/**
 * One row per habit for `month`, using the same `getRate` as the Report tab
 * (days for day-based habits, weeks for weekly_count). pct is empty when nothing was scheduled.
 */
export function buildMonthReportCsv(
  habits: readonly Habit[],
  categories: readonly Category[],
  logs: LogsByHabit,
  month: ISOMonth,
  today: ISODate,
  weekStart: WeekStart,
  labels: MonthReportCsvLabels,
): string {
  const { start, end } = getMonthRange(month);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const rows = habits.map((h) => {
    const r = getRate(h, logs[h.id] ?? {}, start, end, today, weekStart);
    return [
      h.name,
      h.categoryId === null ? labels.uncategorized : (categoryName.get(h.categoryId) ?? labels.uncategorized),
      h.recurrenceType === 'weekly_count' ? labels.unitWeeks : labels.unitDays,
      r.done,
      r.scheduled,
      r.pct,
    ];
  });
  return toCsv([labels.header, ...rows]);
}
