/**
 * The app's six colors, derived from two user choices: the background and the accent (the color
 * of everything that is black in the default design). With no choice the default palette is used
 * unchanged. A chosen color keeps the default design's relationships: lines and tints sit as far
 * from the background, and secondary text as far between accent and background, as by default.
 */
import { getContrastingTextColor, normalizeHexColor, relativeLuminance } from './colors';

export interface Palette {
  /** Text, outlines, filled controls (the accent). */
  ink: string;
  /** Background. */
  paper: string;
  /** Subtle fill (e.g. today's column). */
  tint: string;
  /** Secondary text. */
  muted: string;
  outline: string;
  /** Divider lines. */
  rule: string;
}

export const LIGHT_PALETTE: Palette = {
  ink: '#111111',
  paper: '#FAFAF8',
  tint: '#F0EFEA',
  muted: '#5F5F5B',
  outline: '#8A8A85',
  rule: '#DEDED9',
};

export const DARK_PALETTE: Palette = {
  ink: '#EDEDEA',
  paper: '#121211',
  tint: '#1F1F1D',
  muted: '#A5A5A0',
  outline: '#6F6F6B',
  rule: '#2E2E2B',
};

/** How far secondary text and outlines sit from the accent toward the background. */
const MUTED_MIX = 0.335;
const OUTLINE_MIX = 0.52;
/** Below this, text on the background is hard to read. */
export const MIN_READABLE_CONTRAST = 3;

/** How many recently chosen colors the picker keeps. */
export const COLOR_HISTORY_SIZE = 4;

/** `color` becomes the newest entry; it never appears twice. */
export function addToColorHistory(history: readonly string[], color: string): string[] {
  return [color, ...history.filter((c) => c !== color)].slice(0, COLOR_HISTORY_SIZE);
}

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const n = normalizeHexColor(hex);
  if (!n) throw new Error(`Invalid hex color: ${hex}`);
  return [1, 3, 5].map((i) => parseInt(n.slice(i, i + 2), 16)) as Rgb;
}

function toHex(rgb: Rgb): string {
  return `#${rgb
    .map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

/** `t = 0` is `from`, `t = 1` is `to`. */
export function mixHex(from: string, to: string, t: number): string {
  const a = toRgb(from);
  const b = toRgb(to);
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Rgb);
}

export function isDarkColor(hex: string): boolean {
  return getContrastingTextColor(hex) === '#FFFFFF';
}

/** WCAG contrast ratio, 1-21. */
export function contrastRatio(a: string, b: string): number {
  const [low, high] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/**
 * Moves `background` the way `base.paper` moves to become `shade`: on a light background each
 * channel is scaled down (a darker line), on a dark one it is lifted toward white.
 */
function shadeLike(background: string, base: Palette, shade: string, dark: boolean): string {
  const bg = toRgb(background);
  const from = toRgb(base.paper);
  const to = toRgb(shade);
  return toHex(
    [0, 1, 2].map((i) =>
      dark ? bg[i] + (255 - bg[i]) * ((to[i] - from[i]) / (255 - from[i])) : bg[i] * (to[i] / from[i]),
    ) as Rgb,
  );
}

export interface PaletteChoice {
  /** `#RRGGBB`, or null for the default. */
  accent: string | null;
  /** `#RRGGBB`, or null to follow the system's light / dark background. */
  background: string | null;
  systemDark: boolean;
}

export function buildPalette({ accent, background, systemDark }: PaletteChoice): {
  palette: Palette;
  dark: boolean;
} {
  const dark = background ? isDarkColor(background) : systemDark;
  const base = dark ? DARK_PALETTE : LIGHT_PALETTE;
  if (!accent && !background) return { palette: base, dark };

  const paper = background ?? base.paper;
  const ink = accent ?? base.ink;
  return {
    dark,
    palette: {
      ink,
      paper,
      tint: background ? shadeLike(background, base, base.tint, dark) : base.tint,
      rule: background ? shadeLike(background, base, base.rule, dark) : base.rule,
      muted: mixHex(ink, paper, MUTED_MIX),
      outline: mixHex(ink, paper, OUTLINE_MIX),
    },
  };
}
