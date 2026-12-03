// Single source of truth for design tokens (V3 « Papier » design, DESIGN.md). Two palettes, light and dark.
// - tailwind.config.ts turns each color into a CSS variable (`--c-<name>`, RGB channels) so Tailwind
//   opacity modifiers such as `bg-danger-soft/40` keep working in both themes.
// - vite.config.ts uses the hex values for the PWA manifest and the `theme-color` boot script.
// Text/background pairs are checked for contrast in both palettes in tokens.test.ts.
//
// Identity (Paulin, 2026-12-03): black and cream, very clean. Hierarchy comes from size, weight and space,
// never from color. One accent only, the ink itself (black on cream by day, cream on true black at night).
// Green, orange and red are kept for states (done, soon, late), never for decoration. No gradient, no glow,
// no color per subject.

export const lightColors = {
  // Surfaces, from the page to the most raised layer: cream paper, white cards.
  background: '#faf8f5',
  'surface-sunken': '#f2efe9',
  surface: '#ffffff',
  'surface-raised': '#ffffff',
  border: '#e7e2da',
  'border-strong': '#8c857b',
  text: '#1f1d1a',
  muted: '#6f6960',
  // Titles, logo.
  brand: '#1f1d1a',
  // The single accent is the ink: buttons, links, selected items, progress.
  primary: '#1f1d1a',
  'primary-strong': '#000000',
  'primary-soft': '#efebe4',
  'primary-foreground': '#faf8f5',
  // Quiet emphasis (compositions, tags): a deeper cream and a dark warm grey. Not a color.
  accent: '#f1ede6',
  'accent-strong': '#4a453e',
  // States only.
  danger: '#b42318',
  'danger-soft': '#fcebe8',
  warning: '#94540a',
  'warning-soft': '#fbefdc',
  success: '#1d6b3a',
  'success-soft': '#e6f2e9',
  // Backdrop behind dialogs (used with an opacity) and the one neutral tone of every subject.
  scrim: '#1f1d1a',
  'subject-fallback': '#4a453e',
  // Agenda categories: told apart by their label and icon, never by a color.
  'event-perso': '#3d3832',
  'event-perso-soft': '#f1ede6',
  'event-rdv': '#3d3832',
  'event-rdv-soft': '#f1ede6',
  'event-sortie': '#3d3832',
  'event-sortie-soft': '#f1ede6',
  'event-anniversaire': '#3d3832',
  'event-anniversaire-soft': '#f1ede6',
  'event-devoir': '#1f1d1a',
  'event-devoir-soft': '#ebe6de',
  'event-autre': '#3d3832',
  'event-autre-soft': '#f1ede6',
} as const;

export type ColorName = keyof typeof lightColors;
export type Palette = Record<ColorName, string>;

export const darkColors: Palette = {
  // True black page, warm dark cards; each elevation is one step lighter.
  background: '#000000',
  'surface-sunken': '#0d0c0b',
  surface: '#161513',
  'surface-raised': '#1f1e1b',
  border: '#2a2825',
  'border-strong': '#7a746b',
  text: '#f5f1ea',
  muted: '#a59f95',
  brand: '#faf8f5',
  primary: '#f5f1ea',
  'primary-strong': '#ffffff',
  'primary-soft': '#2a2724',
  'primary-foreground': '#0a0908',
  accent: '#24221f',
  'accent-strong': '#d6cfc4',
  danger: '#ff7a6b',
  'danger-soft': '#2b100c',
  warning: '#f5b451',
  'warning-soft': '#2a1d08',
  success: '#5ad68a',
  'success-soft': '#0d2516',
  scrim: '#000000',
  'subject-fallback': '#d6cfc4',
  'event-perso': '#e2dcd2',
  'event-perso-soft': '#24221f',
  'event-rdv': '#e2dcd2',
  'event-rdv-soft': '#24221f',
  'event-sortie': '#e2dcd2',
  'event-sortie-soft': '#24221f',
  'event-anniversaire': '#e2dcd2',
  'event-anniversaire-soft': '#24221f',
  'event-devoir': '#f5f1ea',
  'event-devoir-soft': '#2a2724',
  'event-autre': '#e2dcd2',
  'event-autre-soft': '#24221f',
};

export const palettes = { light: lightColors as Palette, dark: darkColors } as const;
export type ThemeName = keyof typeof palettes;

/** Back-compatible alias: the light palette. */
export const colors = lightColors;

/** Effects that cannot be expressed as one color: only soft shadows, per theme (no gradient, no glow). */
export const effects: Record<ThemeName, Record<string, string>> = {
  light: {
    'shadow-card': '0 1px 2px rgba(31, 29, 26, 0.04), 0 8px 24px rgba(31, 29, 26, 0.06)',
    'shadow-pop': '0 2px 6px rgba(31, 29, 26, 0.06), 0 18px 48px rgba(31, 29, 26, 0.14)',
  },
  dark: {
    // On true black a shadow is invisible: the card stands out by its surface and its hairline border.
    'shadow-card': '0 0 0 rgba(0, 0, 0, 0)',
    'shadow-pop': '0 24px 60px rgba(0, 0, 0, 0.7)',
  },
};

/** `#RRGGBB` → `R G B` (the format Tailwind needs for `rgb(var(--c-x) / <alpha-value>)`). */
export function hexToChannels(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** All CSS custom properties of a theme (colors only when `withEffects` is false). */
export function themeVariables(theme: ThemeName, withEffects = true): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [name, hex] of Object.entries(palettes[theme])) vars[`--c-${name}`] = hexToChannels(hex);
  if (withEffects) for (const [name, value] of Object.entries(effects[theme])) vars[`--${name}`] = value;
  return vars;
}

/** Tailwind color map: every token reads its CSS variable. */
export const tailwindColors = Object.fromEntries(
  (Object.keys(lightColors) as ColorName[]).map((name) => [name, `rgb(var(--c-${name}) / <alpha-value>)`]),
) as Record<ColorName, string>;

/** Browser chrome color (`theme-color`) and manifest colors of each theme. */
export const chromeColors: Record<ThemeName, string> = {
  light: lightColors.background,
  dark: darkColors.background,
};

/** Rounded corners: cards 18 px, controls 12 px. */
export const radii = {
  card: '1.125rem',
  control: '0.75rem',
  pill: '9999px',
} as const;

export const shadows = {
  card: 'var(--shadow-card)',
  pop: 'var(--shadow-pop)',
} as const;

export const fonts = {
  sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
} as const;

/** Weights stay between 400 and 600 (no thin font, no heavy font): Tailwind's bold classes are capped. */
export const fontWeights = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '600',
  extrabold: '600',
  black: '600',
} as const;

/** Type scale: [size, { lineHeight, letterSpacing, fontWeight }]. */
type FontSize = [string, { lineHeight?: string; letterSpacing?: string; fontWeight?: string }];

export const fontSizes: Record<'hero' | 'display' | 'title' | 'heading' | 'caption' | 'overline', FontSize> = {
  // Big numbers and the greeting (Apple Santé style).
  hero: ['3rem', { lineHeight: '1', letterSpacing: '-0.035em', fontWeight: '600' }],
  display: ['2.25rem', { lineHeight: '2.5rem', letterSpacing: '-0.03em', fontWeight: '600' }],
  title: ['1.75rem', { lineHeight: '2.125rem', letterSpacing: '-0.025em', fontWeight: '600' }],
  heading: ['1.0625rem', { lineHeight: '1.5rem', letterSpacing: '-0.011em', fontWeight: '600' }],
  caption: ['0.75rem', { lineHeight: '1rem', letterSpacing: '0' }],
  overline: ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.06em', fontWeight: '600' }],
};

/**
 * Motion (DESIGN.md): 200 to 400 ms, one soft curve, never a bounce. Only the welcome screen is staged;
 * everything else appears calmly (a short fade at most).
 */
export const motionTokens = {
  fast: 0.2,
  base: 0.25,
  enter: 0.3,
  /** Kept for the pure helpers (counters, bars) that tests describe; nothing on screen counts up any more. */
  count: 0.8,
  bars: 0.4,
  staggerStart: 0.05,
  staggerStep: 0.08,
  staggerMax: 0.7,
  easeOut: [0.22, 1, 0.36, 1] as [number, number, number, number],
  easeInOut: [0.65, 0, 0.35, 1] as [number, number, number, number],
} as const;
