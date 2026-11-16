/**
 * Design tokens. The ONLY place for spacing, radius, line widths and sizes — components must
 * not hard-code these. (Colors come from the Paper theme in `src/theme/index.ts`.)
 *
 * Visual direction (v5): minimal and fully monochrome. Hairline rules, square cells, ink on warm
 * paper. A done day is a diagonal hatch; habits carry no color (categories carry an emoji).
 */

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Radius = {
  /** Marks, bars, inputs: almost square. */
  sm: 2,
  md: 2,
  pill: 999,
} as const;

export const Border = {
  /** Hairline rule used for dividers and outlines. */
  width: 1,
  /** Outline of a filled/empty marker shape. */
  markerWidth: 1.5,
} as const;

export const Size = {
  /** Minimum touch target. */
  touch: 48,
  checkMark: 24,
  /** Progress lines are thin on purpose. */
  progressBar: 2,
  tabIcon: 24,
  emptyStateIcon: 40,
  /** Space reserved at the bottom of lists so the FAB doesn't cover the last row. */
  fabClearance: 88,
  /** Report header: width reserved for a "100%" figure so lines stay aligned. */
  pctColumn: 40,
  /** Report grid: minimum habit-name column width, cell pitch (mark + gap), mark size, gap. */
  monthNameColumn: 84,
  monthCell: 28,
  dayStateMark: 26,
  monthCellGap: 2,
  /** Hatch (done cells): distance between the diagonal lines. */
  hatchGap: 4,
  /** Monthly grid: per-day aggregate bar (max height and width). */
  dayBarHeight: 20,
  dayBarWidth: 5,
  /** Habit detail: square calendar cell, bar-chart plot height and bar width. */
  calendarCell: 42,
  chartHeight: 120,
  chartBar: 18,
} as const;

export const Opacity = {
  disabled: 0.38,
  secondaryText: 0.7,
} as const;

export const Animation = {
  /** ms */
  fast: 150,
} as const;
