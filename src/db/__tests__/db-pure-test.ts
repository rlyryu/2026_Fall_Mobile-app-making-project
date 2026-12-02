import { type CategoryRow, parseDaysOfWeek, rowsToSettings, rowToCategory, rowToHabit, type HabitRow } from '../mappers';
import { LATEST_VERSION, MIGRATIONS, migrateDbIfNeeded, type MigrationDb } from '../migrations';

describe('migrations', () => {
  it('versions are consecutive starting at 1', () => {
    MIGRATIONS.forEach((m, i) => expect(m.version).toBe(i + 1));
    expect(LATEST_VERSION).toBe(MIGRATIONS.length);
  });

  const fakeDb = (userVersion: number) => {
    const executed: string[] = [];
    const db: MigrationDb = {
      execAsync: async (sql) => {
        executed.push(sql);
      },
      getFirstAsync: async <T,>() => ({ user_version: userVersion }) as T,
      withTransactionAsync: async (task) => task(),
    };
    return { db, executed };
  };

  it('applies all migrations to a fresh DB and bumps user_version', async () => {
    const { db, executed } = fakeDb(0);
    await expect(migrateDbIfNeeded(db)).resolves.toBe(LATEST_VERSION);
    expect(executed.filter((s) => s.includes('CREATE TABLE habits'))).toHaveLength(1);
    expect(executed.at(-1)).toBe(`PRAGMA user_version = ${LATEST_VERSION}`);
  });

  it('does nothing when already up to date', async () => {
    const { db, executed } = fakeDb(LATEST_VERSION);
    await migrateDbIfNeeded(db);
    expect(executed).toHaveLength(0);
  });

  it('v5 turns times-per-week habits into daily habits with a weekly goal', () => {
    const v5 = MIGRATIONS.find((m) => m.version === 5)!.sql.replace(/\s+/g, ' ');
    expect(v5).toContain('ADD COLUMN weekly_goal');
    expect(v5).toContain("SET weekly_goal = times_per_week, recurrence_type = 'daily'");
    expect(v5).toContain("WHERE recurrence_type = 'weekly_count'");
  });

  it('refuses a DB from a newer app version', async () => {
    const { db } = fakeDb(LATEST_VERSION + 1);
    await expect(migrateDbIfNeeded(db)).rejects.toThrow();
  });
});

describe('mappers', () => {
  it('maps a category row, dropping an emoji that is not in the allowed list', () => {
    const row: CategoryRow = { id: 1, name: '건강', emoji: '🏃', sort_order: 0, created_at: 5 };
    expect(rowToCategory(row)).toEqual({ id: 1, name: '건강', emoji: '🏃', sortOrder: 0, createdAt: 5 });
    expect(rowToCategory({ ...row, emoji: null }).emoji).toBeNull();
    expect(rowToCategory({ ...row, emoji: 'not an emoji' }).emoji).toBeNull();
  });

  it('parses days_of_week defensively', () => {
    expect(parseDaysOfWeek('[5,1,3,1]')).toEqual([1, 3, 5]);
    expect(parseDaysOfWeek('[0,8,"2",2]')).toEqual([2]);
    expect(parseDaysOfWeek('not json')).toEqual([]);
    expect(parseDaysOfWeek('{"a":1}')).toEqual([]);
  });

  it('maps a habit row', () => {
    const row: HabitRow = {
      id: 1,
      name: '운동',
      category_id: null,
      color: '#1E88E5',
      type: 'check',
      goal_value: 5,
      unit: null,
      goal_direction: 'at_most',
      recurrence_type: 'weekdays',
      recurrence_interval: 2,
      days_of_week: '[1,3]',
      times_per_week: null,
      weekly_goal: null,
      start_date: '2026-11-01',
      archived_at: null,
      sort_order: 0,
      created_at: 0,
      auto_rule: null,
    };
    expect(rowToHabit(row)).toMatchObject({
      name: '운동',
      goalValue: 1, // check is always 1
      goalDirection: 'at_least', // check is always at_least
      recurrenceType: 'weekdays',
      recurrenceInterval: 2,
      daysOfWeek: [1, 3],
      autoRule: null,
    });

    const rule = '{"kind":"wake_screen","windowMin":45}';
    expect(rowToHabit({ ...row, auto_rule: rule }).autoRule).toMatchObject({ kind: 'wake_screen', windowMin: 45 });
    // invalid JSON, or a quantity habit -> manual
    expect(rowToHabit({ ...row, auto_rule: '{oops' }).autoRule).toBeNull();
    expect(rowToHabit({ ...row, type: 'quantity', auto_rule: rule }).autoRule).toBeNull();
  });

  it('builds settings with defaults for missing/invalid values', () => {
    const noColors = { accentColor: null, backgroundColor: null, colorHistory: [] };
    expect(rowsToSettings([])).toEqual({ language: 'system', weekStart: 'sun', dayStartHour: 0, reminderHour: null, ...noColors });
    expect(
      rowsToSettings([
        { key: 'language', value: 'ko' },
        { key: 'week_start', value: 'mon' },
        { key: 'day_start_hour', value: '4' },
        { key: 'reminder_hour', value: '21' },
      ]),
    ).toEqual({ language: 'ko', weekStart: 'mon', dayStartHour: 4, reminderHour: 21, ...noColors });
    expect(
      rowsToSettings([
        { key: 'language', value: 'fr' },
        { key: 'week_start', value: 'tue' },
        { key: 'day_start_hour', value: '24' },
        { key: 'reminder_hour', value: 'null' },
      ]),
    ).toEqual({ language: 'system', weekStart: 'sun', dayStartHour: 0, reminderHour: null, ...noColors });
    expect(rowsToSettings([{ key: 'reminder_hour', value: '0' }]).reminderHour).toBe(0);
    expect(rowsToSettings([{ key: 'reminder_hour', value: '' }]).reminderHour).toBeNull();
  });

  it('reads chosen theme colors and treats anything else as the default', () => {
    const settings = rowsToSettings([
      { key: 'accent_color', value: '#1e4d8c' },
      { key: 'background_color', value: 'null' },
    ]);
    expect(settings.accentColor).toBe('#1E4D8C');
    expect(settings.backgroundColor).toBeNull();
  });

  it('reads the color history, dropping invalid entries', () => {
    const { colorHistory } = rowsToSettings([{ key: 'color_history', value: '#f0e79c,nope,#A2C8F1' }]);
    expect(colorHistory).toEqual(['#F0E79C', '#A2C8F1']);
  });
});
