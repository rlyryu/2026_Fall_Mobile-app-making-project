/**
 * Geometry of the diagonal hatch ("////") that marks a done cell. Pure so it can be unit tested.
 *
 * The hatch is drawn as vertical 1px lines inside a square that is rotated by 45 degrees and
 * clipped by the cell. The square is made big enough to cover the whole cell after rotation.
 */
export interface HatchGeometry {
  /** Side of the rotated square. */
  side: number;
  /** Position of the rotated square inside the clipped cell (centered, may be negative). */
  left: number;
  top: number;
  /** x offsets of the vertical lines inside the rotated square. */
  lines: number[];
}

export function getHatchGeometry(width: number, height: number, gap: number): HatchGeometry {
  const side = Math.ceil(Math.hypot(width, height));
  const lines: number[] = [];
  for (let x = 0; x < side; x += Math.max(1, gap)) lines.push(x);
  return { side, left: (width - side) / 2, top: (height - side) / 2, lines };
}
