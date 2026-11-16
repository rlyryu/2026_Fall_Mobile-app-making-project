import { CATEGORY_EMOJIS, DEFAULT_CATEGORY_EMOJI, normalizeCategoryEmoji } from '../category-emoji';

describe('category emoji', () => {
  it('has unique entries and a default from the list', () => {
    expect(new Set(CATEGORY_EMOJIS).size).toBe(CATEGORY_EMOJIS.length);
    expect(CATEGORY_EMOJIS).toContain(DEFAULT_CATEGORY_EMOJI);
  });

  it('keeps allowed emoji and drops everything else', () => {
    expect(normalizeCategoryEmoji('🏃')).toBe('🏃');
    expect(normalizeCategoryEmoji('abc')).toBeNull();
    expect(normalizeCategoryEmoji('')).toBeNull();
    expect(normalizeCategoryEmoji(null)).toBeNull();
    expect(normalizeCategoryEmoji(undefined)).toBeNull();
  });
});
