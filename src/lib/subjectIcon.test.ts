import { describe, expect, it } from 'vitest';
import { Atom, BookMarked, BookOpen, Dumbbell, Globe, Infinity as InfinityIcon, Landmark, Languages, Lightbulb, Mic, Microscope, Scale, Sigma } from 'lucide-react';
import { subjectIcon } from './subjectIcon';

describe('subjectIcon', () => {
  it('finds a thin icon for each of Paulin’s subjects', () => {
    expect(subjectIcon('Mathématiques')).toBe(Sigma);
    expect(subjectIcon('Maths expertes')).toBe(InfinityIcon);
    expect(subjectIcon('Physique-Chimie')).toBe(Atom);
    expect(subjectIcon('Enseignement scientifique')).toBe(Microscope);
    expect(subjectIcon('Philosophie')).toBe(Lightbulb);
    expect(subjectIcon('Histoire-Géographie')).toBe(Landmark);
    expect(subjectIcon('Anglais LV1')).toBe(Languages);
    expect(subjectIcon('Italien LV2')).toBe(Languages);
    expect(subjectIcon('Anglais section')).toBe(Globe);
    expect(subjectIcon('EMC')).toBe(Scale);
    expect(subjectIcon('EPS')).toBe(Dumbbell);
    expect(subjectIcon('Culture religieuse')).toBe(BookMarked);
    expect(subjectIcon('Grand oral')).toBe(Mic);
  });

  it('falls back to an open book', () => {
    expect(subjectIcon('Atelier')).toBe(BookOpen);
    expect(subjectIcon(undefined)).toBe(BookOpen);
  });
});
