import { relativeLuminance } from '../colors';
import { addToColorHistory, buildPalette, contrastRatio, DARK_PALETTE, LIGHT_PALETTE, mixHex } from '../palette';

describe('addToColorHistory', () => {
  it('puts the newest color first and keeps four', () => {
    const history = ['#000001', '#000002', '#000003', '#000004'];
    expect(addToColorHistory(history, '#000005')).toEqual(['#000005', '#000001', '#000002', '#000003']);
  });

  it('moves a repeated color to the front instead of listing it twice', () => {
    expect(addToColorHistory(['#000001', '#000002'], '#000002')).toEqual(['#000002', '#000001']);
  });
});

describe('buildPalette', () => {
  it('uses the default palettes unchanged when nothing is chosen', () => {
    expect(buildPalette({ accent: null, background: null, systemDark: false })).toEqual({
      palette: LIGHT_PALETTE,
      dark: false,
    });
    expect(buildPalette({ accent: null, background: null, systemDark: true })).toEqual({
      palette: DARK_PALETTE,
      dark: true,
    });
  });

  it('reproduces the default lines and tint when the default background is chosen', () => {
    for (const base of [LIGHT_PALETTE, DARK_PALETTE]) {
      const { palette } = buildPalette({ accent: null, background: base.paper, systemDark: false });
      expect(palette.rule).toBe(base.rule);
      expect(palette.tint).toBe(base.tint);
    }
  });

  it('draws lines darker than a light custom background', () => {
    const { palette, dark } = buildPalette({ accent: null, background: '#F0E79C', systemDark: false });
    expect(dark).toBe(false);
    expect(relativeLuminance(palette.rule)).toBeLessThan(relativeLuminance(palette.paper));
    expect(palette.ink).toBe(LIGHT_PALETTE.ink);
  });

  it('picks readable text for a custom background, whatever the system theme is', () => {
    const onLight = buildPalette({ accent: null, background: '#A2C8F1', systemDark: true });
    expect(onLight.dark).toBe(false);
    expect(onLight.palette.ink).toBe(LIGHT_PALETTE.ink);

    const onDark = buildPalette({ accent: null, background: '#102040', systemDark: false });
    expect(onDark.dark).toBe(true);
    expect(onDark.palette.ink).toBe(DARK_PALETTE.ink);
    expect(relativeLuminance(onDark.palette.rule)).toBeGreaterThan(relativeLuminance('#102040'));
  });

  it('applies the accent and keeps the system background', () => {
    const { palette, dark } = buildPalette({ accent: '#1E4D8C', background: null, systemDark: false });
    expect(dark).toBe(false);
    expect(palette.ink).toBe('#1E4D8C');
    expect(palette.paper).toBe(LIGHT_PALETTE.paper);
    expect(palette.rule).toBe(LIGHT_PALETTE.rule);
    expect(palette.muted).toBe(mixHex('#1E4D8C', LIGHT_PALETTE.paper, 0.335));
  });
});

describe('color helpers', () => {
  it('mixes between two colors', () => {
    expect(mixHex('#000000', '#FFFFFF', 0)).toBe('#000000');
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(mixHex('#000000', '#FFFFFF', 1)).toBe('#FFFFFF');
  });

  it('measures contrast in either order', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21);
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21);
    expect(contrastRatio('#F0E79C', '#FAFAF8')).toBeLessThan(3);
  });
});
