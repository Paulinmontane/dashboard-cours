import { describe, expect, it } from 'vitest';
import { darkColors, lightColors } from '../ui/tokens';
import { contrastRatio, mix, subjectDisplay, withAlpha } from './color';
import { SUBJECT_COLORS } from '../features/subjects/subjects';

describe('color helpers', () => {
  it('mixes two colors', () => {
    expect(mix('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mix('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('adds an alpha channel', () => {
    expect(withAlpha('#112233', 1)).toBe('#112233ff');
    expect(withAlpha('#112233', 0)).toBe('#11223300');
  });
});

describe('subjectDisplay', () => {
  it('draws every subject in the same neutral ink, whatever its stored color (no color per subject)', () => {
    for (const theme of ['light', 'dark'] as const) {
      const expected = theme === 'light' ? lightColors['subject-fallback'] : darkColors['subject-fallback'];
      for (const color of [...SUBJECT_COLORS, '#1e3a8a', '#0f766e', undefined, 'red']) {
        expect(subjectDisplay(color, theme).color).toBe(expected);
      }
    }
  });

  it('keeps the neutral ink visible on cards and its text readable', () => {
    for (const theme of ['light', 'dark'] as const) {
      const palette = theme === 'light' ? lightColors : darkColors;
      const display = subjectDisplay('#2563eb', theme);
      expect(contrastRatio(display.color, palette.surface)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(display.text, display.color)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.text, display.soft)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('never changes the stored value (pure function)', () => {
    const stored = '#2563EB';
    subjectDisplay(stored, 'dark');
    expect(stored).toBe('#2563EB');
  });
});
