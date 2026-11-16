import type { SQLiteDatabase } from 'expo-sqlite';

import { normalizeCategoryEmoji } from '@/lib/category-emoji';
import type { Category } from '@/lib/types';

import { notifyDbChanged } from './events';
import { type CategoryRow, rowToCategory } from './mappers';

export async function listCategories(db: SQLiteDatabase): Promise<Category[]> {
  const rows = await db.getAllAsync<CategoryRow>(
    'SELECT * FROM categories ORDER BY sort_order, id',
  );
  return rows.map(rowToCategory);
}

export async function createCategory(
  db: SQLiteDatabase,
  name: string,
  emoji: string | null = null,
): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO categories (name, emoji, sort_order, created_at)
     VALUES (?, ?, (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM categories), ?)`,
    name.trim(),
    normalizeCategoryEmoji(emoji),
    Date.now(),
  );
  notifyDbChanged();
  return result.lastInsertRowId;
}

export async function updateCategory(
  db: SQLiteDatabase,
  id: number,
  name: string,
  emoji: string | null,
): Promise<void> {
  await db.runAsync(
    'UPDATE categories SET name = ?, emoji = ? WHERE id = ?',
    name.trim(),
    normalizeCategoryEmoji(emoji),
    id,
  );
  notifyDbChanged();
}

/** Habits in the category become uncategorized (FK `ON DELETE SET NULL`). */
export async function deleteCategory(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
  notifyDbChanged();
}
