import { dark, light } from '../../src/presentation/theme';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe.each([
  ['light', light],
  ['dark', dark],
])('%s theme', (_, colors) => {
  it('keeps disabled button text readable, on its fill and on bare surfaces', () => {
    for (const background of [colors.disabled, colors.surface, colors.bg]) {
      expect(contrast(colors.onDisabled, background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
