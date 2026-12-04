// WCAG 2.x contrast helpers for `#RRGGBB` colors, and display colors of subjects per theme.
import { palettes, type ThemeName } from '../ui/tokens';

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function toRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
}

/** Relative luminance, from 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Contrast ratio between two colors, from 1 to 21 (4.5 is the minimum for normal text). */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Mixes `hex` with `target` (`amount` from 0 = unchanged to 1 = target). */
export function mix(hex: string, target: string, amount: number): string {
  const a = toRgb(hex);
  const b = toRgb(target);
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * amount) as [number, number, number]);
}

/** `#RRGGBB` with an alpha channel, for tinted fills (`#RRGGBBAA`). */
export function withAlpha(hex: string, alpha: number): string {
  return `${hex}${Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0')}`;
}

export type SubjectDisplay = {
  /** Color to draw dots, bars and borders with. */
  color: string;
  /** Readable text on `color`. */
  text: string;
  /** Light tint behind normal text (course blocks of the week grid). */
  soft: string;
};

/**
 * Display color of a subject in a theme (V3 design). Paulin asked for no color per subject: a subject is told
 * apart by its name and, where useful, a thin icon. Every subject is therefore drawn in the same neutral ink,
 * whatever color is stored. The stored colors stay in the data untouched (`hex` is ignored, never changed),
 * so an older export still round-trips.
 */
export function subjectDisplay(_hex: string | undefined, theme: ThemeName): SubjectDisplay {
  const palette = palettes[theme];
  return { color: palette['subject-fallback'], text: palette.surface, soft: palette['surface-sunken'] };
}
