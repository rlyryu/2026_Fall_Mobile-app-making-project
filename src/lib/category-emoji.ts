/**
 * Categories are told apart by an emoji instead of a color. The choice is a fixed list (no free
 * text) so IME/ZWJ edge cases never reach the DB; `null` means "no emoji".
 */
export const CATEGORY_EMOJIS = [
  '🌱', '🏃', '📖', '💼', '🏠', '💰', '🎨', '🧘', '🍎', '💤', '🎵', '✨',
] as const;

export const DEFAULT_CATEGORY_EMOJI = CATEGORY_EMOJIS[0];

/** Returns the value if it is one of the allowed emoji, otherwise null. */
export function normalizeCategoryEmoji(value: string | null | undefined): string | null {
  return value && (CATEGORY_EMOJIS as readonly string[]).includes(value) ? value : null;
}
