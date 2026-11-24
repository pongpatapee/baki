/**
 * Design tokens. The app has four visual styles (Slate is the default). Each style has a light
 * and a dark palette plus its own shape and type settings. The user picks a style and a mode in
 * Settings → Appearance; `resolveTheme` combines the two.
 *
 * Every colour that components tint with an alpha suffix (e.g. `color + '26'` in Badge) must be a
 * 6-digit hex. The test in __tests__/themeTokens.test.ts enforces that, along with contrast.
 */

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  primaryMuted: string;
  onPrimary: string;
  /** Tappable text such as exercise names. Equals `primary` unless the accent is too loud for text. */
  link: string;
  success: string;
  successMuted: string;
  onSuccess: string;
  warning: string;
  danger: string;
  dangerMuted: string;
  onDanger: string;
  /** Personal records. */
  pr: string;
  prMuted: string;
  /** Set-type accents */
  warmup: string;
  failure: string;
  drop: string;
  /** Scrim behind sheets and dialogs (may be rgba). */
  overlay: string;
  /** Background behind exercise photos, which are shot on white. */
  imageBackdrop: string;
  /** Chart series palette, in order */
  chart: string[];
}

export type ThemeStyle = 'slate' | 'ember' | 'ink' | 'tide';
export type ThemeMode = 'light' | 'dark';

export interface Theme {
  style: ThemeStyle;
  dark: boolean;
  colors: ThemeColors;
  spacing: (n: number) => number;
  radius: {
    sm: number;
    md: number;
    lg: number;
    pill: number;
    /** Buttons (999 = pill). */
    button: number;
    /** Filter chips and badges (999 = pill). */
    chip: number;
    /** Exercise thumbnails (999 = circle). */
    avatar: number;
  };
  /** Card edge treatment: a hairline border, a soft shadow (CSS box-shadow syntax), or neither. */
  card: { border: boolean; shadow?: string };
  font: {
    size: { xs: number; sm: number; md: number; lg: number; xl: number; xxl: number; display: number };
    weight: { regular: '400'; medium: '500'; semibold: '600'; bold: '700'; heavy: '800' };
    /** Weights for the title/display and heading text variants. */
    titleWeight: '600' | '700' | '800';
    headingWeight: '600' | '700';
    /** Section headers: small caps labels or sentence-case labels. */
    sectionLabel: { uppercase: boolean; letterSpacing: number };
  };
}

interface StyleDefinition {
  name: string;
  description: string;
  light: ThemeColors;
  dark: ThemeColors;
  radius: Theme['radius'];
  card: Record<ThemeMode, Theme['card']>;
  titleWeight: Theme['font']['titleWeight'];
  headingWeight: Theme['font']['headingWeight'];
  sectionLabel: Theme['font']['sectionLabel'];
}

const LIGHT_OVERLAY = 'rgba(15,18,24,0.45)';
const DARK_OVERLAY = 'rgba(0,0,0,0.6)';

export const THEME_STYLES: Record<ThemeStyle, StyleDefinition> = {
  slate: {
    name: 'Slate',
    description: 'Calm neutrals, indigo accent',
    light: {
      background: '#F5F6F8',
      surface: '#FFFFFF',
      surfaceAlt: '#EEF0F4',
      border: '#E1E4EA',
      text: '#12141A',
      textMuted: '#5C6370',
      textFaint: '#8D93A0',
      primary: '#4353D9',
      primaryMuted: '#E9ECFC',
      onPrimary: '#FFFFFF',
      link: '#3A49C9',
      success: '#18794C',
      successMuted: '#E5F4EC',
      onSuccess: '#FFFFFF',
      warning: '#B45F0C',
      danger: '#C21F36',
      dangerMuted: '#FBE6E9',
      onDanger: '#FFFFFF',
      pr: '#A87F00',
      prMuted: '#FBF2D6',
      warmup: '#C45F0E',
      failure: '#C21F36',
      drop: '#7C4DDB',
      overlay: LIGHT_OVERLAY,
      imageBackdrop: '#FFFFFF',
      chart: ['#4353D9', '#0E9C9C', '#C45F0E', '#18794C', '#C2417A', '#7C4DDB'],
    },
    dark: {
      background: '#0D0F14',
      surface: '#161922',
      surfaceAlt: '#1F2330',
      border: '#2A2F3D',
      text: '#EEF0F5',
      textMuted: '#A2A9B8',
      textFaint: '#6C7384',
      primary: '#8B97FF',
      primaryMuted: '#232849',
      onPrimary: '#0B0E26',
      link: '#9BA5FF',
      success: '#3DD68C',
      successMuted: '#13291F',
      onSuccess: '#06150E',
      warning: '#FF9F43',
      danger: '#FF6B7A',
      dangerMuted: '#3A1A20',
      onDanger: '#1F0508',
      pr: '#F5C542',
      prMuted: '#332B12',
      warmup: '#FF9F43',
      failure: '#FF6B7A',
      drop: '#B69CFF',
      overlay: DARK_OVERLAY,
      imageBackdrop: '#FFFFFF',
      chart: ['#8B97FF', '#2EC8C8', '#FF9F43', '#3DD68C', '#F27BB0', '#B69CFF'],
    },
    radius: { sm: 8, md: 12, lg: 16, pill: 999, button: 12, chip: 999, avatar: 10 },
    card: { light: { border: true }, dark: { border: false } },
    titleWeight: '700',
    headingWeight: '600',
    sectionLabel: { uppercase: true, letterSpacing: 0.9 },
  },

  ember: {
    name: 'Ember',
    description: 'Warm and athletic, burnt orange',
    light: {
      background: '#F6F4F1',
      surface: '#FFFFFF',
      surfaceAlt: '#F0ECE6',
      border: '#E6DFD6',
      text: '#1C1917',
      textMuted: '#6B635A',
      textFaint: '#9C9389',
      primary: '#C2490B',
      primaryMuted: '#FDEBDD',
      onPrimary: '#FFFFFF',
      link: '#B8440A',
      success: '#257A42',
      successMuted: '#E6F3E9',
      onSuccess: '#FFFFFF',
      warning: '#A86A00',
      danger: '#C81E55',
      dangerMuted: '#FBE3EB',
      onDanger: '#FFFFFF',
      pr: '#A87F00',
      prMuted: '#FBF1D2',
      // Orange is the accent, so warm-ups are sky blue to stay distinct.
      warmup: '#1E7FC2',
      failure: '#C81E55',
      drop: '#7A5AF8',
      overlay: LIGHT_OVERLAY,
      imageBackdrop: '#FFFFFF',
      chart: ['#C2490B', '#1E7FC2', '#257A42', '#A86A00', '#7A5AF8', '#C81E55'],
    },
    dark: {
      background: '#12100E',
      surface: '#1D1A17',
      surfaceAlt: '#27231F',
      border: '#36302A',
      text: '#F6F1EB',
      textMuted: '#B3A99D',
      textFaint: '#7C7268',
      primary: '#FF7A2F',
      primaryMuted: '#3B2415',
      onPrimary: '#1E0E03',
      link: '#FF8A45',
      success: '#4CC37A',
      successMuted: '#162D20',
      onSuccess: '#061409',
      warning: '#F5B041',
      danger: '#FF5C8A',
      dangerMuted: '#3A1724',
      onDanger: '#1F0510',
      pr: '#FFC94A',
      prMuted: '#3A2F12',
      warmup: '#4FB3F5',
      failure: '#FF5C8A',
      drop: '#A68BFF',
      overlay: DARK_OVERLAY,
      imageBackdrop: '#FFFFFF',
      chart: ['#FF7A2F', '#4FB3F5', '#4CC37A', '#F5B041', '#A68BFF', '#FF5C8A'],
    },
    radius: { sm: 10, md: 14, lg: 20, pill: 999, button: 14, chip: 999, avatar: 12 },
    card: {
      light: { border: false, shadow: '0px 1px 2px rgba(60,40,20,0.06), 0px 4px 14px rgba(60,40,20,0.06)' },
      dark: { border: false },
    },
    titleWeight: '800',
    headingWeight: '700',
    sectionLabel: { uppercase: true, letterSpacing: 0.5 },
  },

  ink: {
    name: 'Ink & Volt',
    description: 'High-contrast monochrome, volt highlights',
    light: {
      background: '#FFFFFF',
      surface: '#F4F4F5',
      surfaceAlt: '#E9E9EC',
      border: '#E2E2E6',
      text: '#0A0A0A',
      textMuted: '#5C5C63',
      textFaint: '#9A9AA1',
      primary: '#0A0A0A',
      primaryMuted: '#E9E9EC',
      onPrimary: '#FFFFFF',
      link: '#0A0A0A',
      // Volt is a fill only; text on it is always ink.
      success: '#C8F03C',
      successMuted: '#EEF8CC',
      onSuccess: '#0A0A0A',
      warning: '#B85F00',
      danger: '#C4231F',
      dangerMuted: '#FCE5E4',
      onDanger: '#FFFFFF',
      pr: '#A87F00',
      prMuted: '#FBF0C9',
      warmup: '#C26400',
      failure: '#C4231F',
      drop: '#5B4BFF',
      overlay: LIGHT_OVERLAY,
      imageBackdrop: '#FFFFFF',
      chart: ['#0A0A0A', '#5B4BFF', '#C26400', '#0E8C8C', '#C4231F', '#6B6B73'],
    },
    dark: {
      background: '#000000',
      surface: '#111113',
      surfaceAlt: '#1C1C1F',
      border: '#27272A',
      text: '#FAFAFA',
      textMuted: '#A1A1AA',
      textFaint: '#6B6B73',
      primary: '#FAFAFA',
      primaryMuted: '#1F1F22',
      onPrimary: '#000000',
      link: '#FAFAFA',
      success: '#D4FF3A',
      successMuted: '#1A2108',
      onSuccess: '#0A0A0A',
      warning: '#FF9F2E',
      danger: '#FF5A4F',
      dangerMuted: '#331311',
      onDanger: '#1F0503',
      pr: '#FFD23F',
      prMuted: '#2E2608',
      warmup: '#FF9F2E',
      failure: '#FF5A4F',
      drop: '#8F84FF',
      overlay: 'rgba(0,0,0,0.7)',
      imageBackdrop: '#FFFFFF',
      chart: ['#E4E4E7', '#D4FF3A', '#8F84FF', '#FF9F2E', '#2EC8C8', '#FF5A4F'],
    },
    radius: { sm: 4, md: 6, lg: 8, pill: 999, button: 6, chip: 4, avatar: 4 },
    card: { light: { border: true }, dark: { border: true } },
    titleWeight: '600',
    headingWeight: '600',
    sectionLabel: { uppercase: true, letterSpacing: 1.4 },
  },

  tide: {
    name: 'Tide',
    description: 'Soft and fresh, sea-glass teal',
    light: {
      background: '#F1F6F5',
      surface: '#FFFFFF',
      surfaceAlt: '#E6EFED',
      border: '#D8E4E1',
      text: '#0F1F1C',
      textMuted: '#52635F',
      textFaint: '#8A9A96',
      primary: '#0B7D70',
      primaryMuted: '#DCF1ED',
      onPrimary: '#FFFFFF',
      link: '#0B7A6E',
      // Completion is the accent in this style.
      success: '#0B7D70',
      successMuted: '#E0F3EF',
      onSuccess: '#FFFFFF',
      warning: '#B5630C',
      danger: '#C32F3E',
      dangerMuted: '#FBE6E8',
      onDanger: '#FFFFFF',
      pr: '#A87C00',
      prMuted: '#FBF1D6',
      warmup: '#C26A0E',
      failure: '#C32F3E',
      drop: '#6E62E5',
      overlay: LIGHT_OVERLAY,
      imageBackdrop: '#FFFFFF',
      chart: ['#0B7D70', '#6E62E5', '#C26A0E', '#1F7AE0', '#C32F3E', '#8A9A96'],
    },
    dark: {
      background: '#0A1211',
      surface: '#121D1B',
      surfaceAlt: '#1A2826',
      border: '#243532',
      text: '#E9F3F1',
      textMuted: '#9DB2AD',
      textFaint: '#657A75',
      primary: '#34D1BF',
      primaryMuted: '#123833',
      onPrimary: '#03201C',
      link: '#4FDCCB',
      success: '#34D1BF',
      successMuted: '#10302C',
      onSuccess: '#03201C',
      warning: '#FFA24C',
      danger: '#FF6B78',
      dangerMuted: '#3A1A1E',
      onDanger: '#1F0508',
      pr: '#F7C948',
      prMuted: '#352D13',
      warmup: '#FFA24C',
      failure: '#FF6B78',
      drop: '#A79BFF',
      overlay: DARK_OVERLAY,
      imageBackdrop: '#FFFFFF',
      chart: ['#34D1BF', '#A79BFF', '#FFA24C', '#5AB0FF', '#FF6B78', '#9DB2AD'],
    },
    radius: { sm: 10, md: 16, lg: 22, pill: 999, button: 999, chip: 999, avatar: 999 },
    card: {
      light: { border: false, shadow: '0px 1px 2px rgba(15,40,35,0.04), 0px 6px 18px rgba(15,40,35,0.05)' },
      dark: { border: false },
    },
    titleWeight: '700',
    headingWeight: '600',
    sectionLabel: { uppercase: false, letterSpacing: 0 },
  },
};

export const DEFAULT_THEME_STYLE: ThemeStyle = 'slate';
export const THEME_STYLE_ORDER: ThemeStyle[] = ['slate', 'ember', 'ink', 'tide'];

export function isThemeStyle(value: unknown): value is ThemeStyle {
  return typeof value === 'string' && value in THEME_STYLES;
}

const spacing = (n: number) => n * 4;
const fontSize = { xs: 11, sm: 13, md: 15, lg: 17, xl: 20, xxl: 26, display: 34 };
const fontWeight = { regular: '400', medium: '500', semibold: '600', bold: '700', heavy: '800' } as const;

/** Builds the theme for a style and mode. Unknown styles (e.g. from an old setting) fall back to Slate. */
export function resolveTheme(style: unknown, mode: ThemeMode): Theme {
  const key = isThemeStyle(style) ? style : DEFAULT_THEME_STYLE;
  const def = THEME_STYLES[key];
  return {
    style: key,
    dark: mode === 'dark',
    colors: def[mode],
    spacing,
    radius: def.radius,
    card: def.card[mode],
    font: {
      size: fontSize,
      weight: fontWeight,
      titleWeight: def.titleWeight,
      headingWeight: def.headingWeight,
      sectionLabel: def.sectionLabel,
    },
  };
}

export const lightTheme = resolveTheme(DEFAULT_THEME_STYLE, 'light');
export const darkTheme = resolveTheme(DEFAULT_THEME_STYLE, 'dark');
