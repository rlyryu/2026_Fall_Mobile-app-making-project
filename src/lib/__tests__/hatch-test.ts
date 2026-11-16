import { getHatchGeometry } from '../hatch';

describe('getHatchGeometry', () => {
  it('covers the whole cell after a 45 degree rotation', () => {
    const g = getHatchGeometry(26, 26, 4);
    expect(g.side).toBeGreaterThanOrEqual(Math.hypot(26, 26));
    // centered: the rotated square sticks out equally on every side
    expect(g.left).toBe(g.top);
    expect(g.left + g.side / 2).toBe(13);
  });

  it('spaces lines by the gap and stays inside the square', () => {
    const g = getHatchGeometry(26, 26, 4);
    expect(g.lines[0]).toBe(0);
    g.lines.slice(1).forEach((x, i) => expect(x - g.lines[i]).toBe(4));
    expect(g.lines.at(-1)).toBeLessThan(g.side);
  });

  it('handles non-square cells (half-filled "partial" mark)', () => {
    const g = getHatchGeometry(24, 12, 4);
    expect(g.side).toBe(Math.ceil(Math.hypot(24, 12)));
    expect(g.top + g.side / 2).toBe(6);
  });

  it('never loops forever on a zero gap', () => {
    expect(getHatchGeometry(10, 10, 0).lines.length).toBeGreaterThan(0);
  });
});
