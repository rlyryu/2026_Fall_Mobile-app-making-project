import { compareHabitOrder, idsBySlot, moveItem, moveSlot, slotAt, slotsOf } from '../order';

describe('compareHabitOrder', () => {
  it('sorts by sort_order, then by id', () => {
    const habits = [
      { id: 3, sortOrder: 1 },
      { id: 2, sortOrder: 0 },
      { id: 1, sortOrder: 1 },
    ];
    expect([...habits].sort(compareHabitOrder).map((h) => h.id)).toEqual([2, 1, 3]);
  });
});

describe('moveItem', () => {
  it('swaps with the neighbour', () => {
    expect(moveItem([1, 2, 3], 1, -1)).toEqual([2, 1, 3]);
    expect(moveItem([1, 2, 3], 1, 1)).toEqual([1, 3, 2]);
  });

  it('does nothing past either end and never changes the input', () => {
    const items = [1, 2, 3];
    expect(moveItem(items, 0, -1)).toEqual([1, 2, 3]);
    expect(moveItem(items, 2, 1)).toEqual([1, 2, 3]);
    moveItem(items, 0, 1);
    expect(items).toEqual([1, 2, 3]);
  });
});

describe('drag slots', () => {
  const slots = slotsOf([10, 20, 30, 40]);

  it('maps ids to positions and back', () => {
    expect(slots).toEqual({ 10: 0, 20: 1, 30: 2, 40: 3 });
    expect(idsBySlot(slots)).toEqual([10, 20, 30, 40]);
  });

  it('finds the slot under a dragged row, staying inside the list', () => {
    expect(slotAt(0, 60, 4)).toBe(0);
    expect(slotAt(89, 60, 4)).toBe(1);
    expect(slotAt(91, 60, 4)).toBe(2);
    expect(slotAt(-50, 60, 4)).toBe(0);
    expect(slotAt(999, 60, 4)).toBe(3);
  });

  it('shifts the rows in between when moving down or up', () => {
    expect(idsBySlot(moveSlot(slots, 10, 2))).toEqual([20, 30, 10, 40]);
    expect(idsBySlot(moveSlot(slots, 40, 1))).toEqual([10, 40, 20, 30]);
    expect(idsBySlot(moveSlot(slots, 20, 1))).toEqual([10, 20, 30, 40]);
  });
});
