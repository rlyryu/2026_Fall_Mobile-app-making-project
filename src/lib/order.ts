/** The user's own habit order (Home, Habits, reorder screen). Pure. */
import type { Habit } from './types';

/** `sort_order`, then creation order. */
export function compareHabitOrder(
  a: Pick<Habit, 'sortOrder' | 'id'>,
  b: Pick<Habit, 'sortOrder' | 'id'>,
): number {
  return a.sortOrder - b.sortOrder || a.id - b.id;
}

/** A copy with the item at `index` swapped with its neighbour; unchanged at either end. */
export function moveItem<T>(items: readonly T[], index: number, delta: -1 | 1): T[] {
  const out = [...items];
  const target = index + delta;
  if (index < 0 || index >= out.length || target < 0 || target >= out.length) return out;
  [out[index], out[target]] = [out[target], out[index]];
  return out;
}

// ---------------------------------------------------------------------------
// Drag to reorder. A "slot" is a row's position. These run on the UI thread while dragging
// ('worklet'), and are plain functions anywhere else.
// ---------------------------------------------------------------------------

/** habit id -> slot */
export type Slots = Record<number, number>;

export function slotsOf(ids: readonly number[]): Slots {
  const slots: Slots = {};
  ids.forEach((id, slot) => {
    slots[id] = slot;
  });
  return slots;
}

/** The slot that a row dragged to `top` is over. */
export function slotAt(top: number, rowHeight: number, count: number): number {
  'worklet';
  return Math.max(0, Math.min(count - 1, Math.round(top / rowHeight)));
}

/** Moves `id` to slot `to`; the rows in between shift by one to make room. */
export function moveSlot(slots: Slots, id: number, to: number): Slots {
  'worklet';
  const from = slots[id];
  const out: Slots = {};
  for (const key in slots) {
    const other = Number(key);
    const slot = slots[other];
    if (other === id) out[other] = to;
    else if (slot > from && slot <= to) out[other] = slot - 1;
    else if (slot >= to && slot < from) out[other] = slot + 1;
    else out[other] = slot;
  }
  return out;
}

/** The ids from first to last slot. */
export function idsBySlot(slots: Slots): number[] {
  'worklet';
  return Object.keys(slots)
    .map(Number)
    .sort((a, b) => slots[a] - slots[b]);
}
