/**
 * Design tokens. The ONLY place for spacing, radius, line widths and sizes — components must
 * not hard-code these. (Colors come from the Paper theme in `src/theme/index.ts`.)
 *
 * Visual direction (v5): minimal and fully monochrome. Hairline rules, square cells, ink on warm
 * paper. A done day is a diagonal hatch; habits carry no color (categories carry an emoji).
 */

export const Spacing = {
  /** Hairline gaps: between a label and its value. */
  hair: 2,
  xs: 4,
  /** Between a headline figure and its bar. */
  tight: 6,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Radius = {
  /** Marks, bars, inputs: square (the design has no rounded corners). */
  sm: 0,
  md: 0,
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
  /** Home row: flame next to the streak number, and the photo (camera) button's icon. */
  streakIcon: 16,
  photoIcon: 22,
  /** Progress lines are thin on purpose. */
  progressBar: 2,
  tabIcon: 24,
  appBarIcon: 22,
  /** Reorder screen: fixed row height (rows are placed by position while dragging). */
  reorderRow: 56,
  /** Trailing chevron in settings rows. */
  chevron: 24,
  /** Monochrome switch: square track and knob. */
  switchTrackWidth: 44,
  switchTrackHeight: 24,
  switchKnob: 16,
  switchInset: 3,
  emptyStateIcon: 40,
  /** Space reserved at the bottom of lists so the FAB doesn't cover the last row. */
  fabClearance: 88,
  /** Report header: width reserved for a "100%" figure so lines stay aligned. */
  pctColumn: 40,
  /** Report grid: minimum habit-name column width, cell pitch (mark + gap), mark size, gap. */
  monthNameColumn: 84,
  monthCell: 26,
  dayStateMark: 26,
  monthCellGap: 2,
  /** Monthly report: space above and below the line between week blocks. */
  weekBlockGap: 12,
  /** Habits list: width of the little rate bar under the percentage. */
  rateBarWidth: 52,
  /** Month tab: width of the Monthly/Weekly switch. */
  segmented: 176,
  /** Section-header month arrows / sort button. */
  sectionButton: 40,
  /** Hour picker wheel: row height and number of visible rows. */
  pickerRow: 44,
  pickerRows: 5,
  /** Hatch (done cells): distance between the diagonal lines. */
  hatchGap: 4,
  /** Habit detail: square calendar cell, bar-chart plot height and bar width. */
  calendarCell: 42,
  /** Settings: the chosen-color square. Color picker: history / preview chips, panel, sliders. */
  colorSquare: 32,
  colorChip: 24,
  colorPanel: 180,
  colorSlider: 24,
  chartHeight: 120,
  chartBar: 18,
} as const;

/** Font weights (React Native wants strings). */
export const Weight = {
  regular: '400',
  medium: '500',
  bold: '700',
} as const;

/**
 * Text styles, copied from the Figma file (every text layer uses one of these). `tracking` is the
 * Figma letter spacing (% of size) converted to px. Fonts: Noto Sans KR in Figma = Android's
 * system Korean font, so no font family is set; the 24px display uses the system default.
 * `src/theme/index.ts` maps these onto Paper's variants, so components use `variant`, not sizes.
 */
export const Type = {
  /** 12/14 Medium: day numbers, meta text, small labels. */
  label: { size: 12, line: 14, weight: Weight.medium, tracking: -0.06 },
  /** 13/18 Regular: body, segmented labels, secondary text. */
  body: { size: 13, line: 18, weight: Weight.regular, tracking: -0.13 },
  /** 13/18 Bold: selected / emphasised body. */
  bodyStrong: { size: 13, line: 18, weight: Weight.bold, tracking: -0.13 },
  /** 15/20 Regular: habit names. */
  name: { size: 15, line: 20, weight: Weight.regular, tracking: -0.225 },
  /** 16/22 Medium: app bar titles, streak lengths. */
  title: { size: 16, line: 22, weight: Weight.medium, tracking: -0.24 },
  /** 18/24 Medium: selected row of the hour wheel. */
  heading: { size: 18, line: 24, weight: Weight.medium, tracking: 0 },
  /** 24/32 Medium: screen titles and big figures. */
  display: { size: 24, line: 32, weight: Weight.medium, tracking: -0.48 },
  /** Category emoji in the category dialog. */
  emoji: { size: 20, line: 26, weight: Weight.regular, tracking: 0 },
} as const;

export const Opacity = {
  disabled: 0.38,
  secondaryText: 0.7,
} as const;

export const Animation = {
  /** ms */
  fast: 150,
} as const;
