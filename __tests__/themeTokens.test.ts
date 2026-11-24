import { resolveTheme, THEME_STYLE_ORDER, THEME_STYLES, type ThemeColors, type ThemeMode } from '@/theme/tokens';

const HEX6 = /^#[0-9A-F]{6}$/i;

function channel(hex: string, i: number): number {
  const c = parseInt(hex.slice(i, i + 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// [foreground, background, minimum ratio]. 4.5 is WCAG AA for body text; 3 is for bold labels,
// icons and set-type letters. Faint text (placeholders, secondary hints) only has to stay visible.
const PAIRS: [keyof ThemeColors, keyof ThemeColors, number][] = [
  ['text', 'background', 7],
  ['text', 'surface', 7],
  ['textMuted', 'surface', 4.5],
  ['textMuted', 'background', 4.5],
  ['link', 'surface', 4.5],
  ['onPrimary', 'primary', 4.5],
  ['onSuccess', 'success', 4.5],
  ['onDanger', 'danger', 3],
  ['danger', 'dangerMuted', 4.5],
  ['text', 'successMuted', 7],
  ['pr', 'surface', 3],
  ['warmup', 'surface', 3],
  ['failure', 'surface', 3],
  ['drop', 'surface', 3],
  ['textFaint', 'surface', 2.4],
];

const CASES = THEME_STYLE_ORDER.flatMap((style) => (['light', 'dark'] as ThemeMode[]).map((mode) => [style, mode] as const));

describe.each(CASES)('%s / %s', (style, mode) => {
  const colors = THEME_STYLES[style][mode];

  it('uses 6-digit hex for every colour except the overlay', () => {
    for (const [key, value] of Object.entries(colors)) {
      if (key === 'overlay') continue;
      const values = Array.isArray(value) ? value : [value];
      for (const v of values) expect({ key, v, ok: HEX6.test(v) }).toEqual({ key, v, ok: true });
    }
  });

  it('has six chart colours', () => {
    expect(colors.chart).toHaveLength(6);
  });

  it.each(PAIRS)('%s on %s meets %d:1', (fg, bg, min) => {
    const ratio = contrast(colors[fg] as string, colors[bg] as string);
    expect(Math.round(ratio * 100) / 100).toBeGreaterThanOrEqual(min);
  });

  it('keeps the primary accent distinct from danger', () => {
    expect(colors.primary.toLowerCase()).not.toBe(colors.danger.toLowerCase());
  });
});

describe('resolveTheme', () => {
  it('falls back to Slate for an unknown style', () => {
    expect(resolveTheme('neon', 'dark').style).toBe('slate');
    expect(resolveTheme(undefined, 'light').colors).toBe(THEME_STYLES.slate.light);
  });

  it('picks the palette and card treatment for the mode', () => {
    const t = resolveTheme('ember', 'dark');
    expect(t.dark).toBe(true);
    expect(t.colors).toBe(THEME_STYLES.ember.dark);
    expect(t.card).toBe(THEME_STYLES.ember.card.dark);
  });
});
