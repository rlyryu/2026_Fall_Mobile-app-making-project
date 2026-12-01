/** Pure rules for habit proof photos (one per habit and date). No React, DB or file system. */
import type { ISODate } from './types';

/** Side of the stored square, in pixels. Enough for the calendar cell and a larger preview. */
export const PHOTO_SIZE = 512;

export interface CropRect {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

/** The largest centered square of a `width` × `height` image. */
export function centerSquareCrop(width: number, height: number): CropRect {
  const side = Math.floor(Math.min(width, height));
  return {
    originX: Math.floor((width - side) / 2),
    originY: Math.floor((height - side) / 2),
    width: side,
    height: side,
  };
}

/** Unique per save, so a replaced photo never shows a cached image under the same name. */
export function photoFileName(habitId: number, date: ISODate, stamp: number): string {
  return `${habitId}_${date}_${stamp}.jpg`;
}

/** Stored files that no record points to any more (e.g. their habit was deleted). */
export function unreferencedFiles(files: readonly string[], referenced: readonly string[]): string[] {
  const used = new Set(referenced);
  return files.filter((f) => !used.has(f));
}
