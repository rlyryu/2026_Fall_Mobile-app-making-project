import { centerSquareCrop, photoFileName, unreferencedFiles } from '../photo';

describe('centerSquareCrop', () => {
  it('cuts the sides of a wide image', () => {
    expect(centerSquareCrop(1280, 600)).toEqual({ originX: 340, originY: 0, width: 600, height: 600 });
  });

  it('cuts the top and bottom of a tall image', () => {
    expect(centerSquareCrop(399, 501)).toEqual({ originX: 0, originY: 51, width: 399, height: 399 });
  });

  it('keeps a square image whole', () => {
    expect(centerSquareCrop(500, 500)).toEqual({ originX: 0, originY: 0, width: 500, height: 500 });
  });

  it('never leaves the image', () => {
    const c = centerSquareCrop(1001, 600);
    expect(c.originX + c.width).toBeLessThanOrEqual(1001);
    expect(c.originY + c.height).toBeLessThanOrEqual(600);
  });
});

describe('photo files', () => {
  it('names a file after its habit, date and save time', () => {
    expect(photoFileName(3, '2026-11-16', 1700000000000)).toBe('3_2026-11-16_1700000000000.jpg');
  });

  it('finds files without a record', () => {
    expect(unreferencedFiles(['a.jpg', 'b.jpg', 'c.jpg'], ['b.jpg'])).toEqual(['a.jpg', 'c.jpg']);
  });
});
