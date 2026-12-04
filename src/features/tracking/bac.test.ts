// Bac (P2-M27): coefficients of session 2027, periods of the year, rounding, projection and mentions.
import { describe, expect, it } from 'vitest';
import { bacSettingsSchema, settingsSchema, DEFAULT_SETTINGS } from '../../lib/schemas';
import { applyImport } from '../importer/importFormat';
import { migrate } from '../../store/migrations';
import { createEmptyData } from '../../store/data';
import { makeGrade, makeSubject } from '../../test/fixtures';
import {
  bacLines,
  bestLever,
  effectiveLinks,
  mentionOf,
  projectBac,
  roundUpTenth,
  schoolPeriods,
  schoolYearStart,
  subjectYear,
  withMark,
} from './bac';
import { gradeItems } from './tracking';

const TODAY = '2026-12-03';
const subjects = [
  makeSubject({ id: 'pc', name: 'Physique-Chimie' }),
  makeSubject({ id: 'maths', name: 'Mathématiques' }),
  makeSubject({ id: 'mx', name: 'Maths expertes' }),
  makeSubject({ id: 'hg', name: 'Histoire-Géographie' }),
  makeSubject({ id: 'ang', name: 'Anglais' }),
  makeSubject({ id: 'ita', name: 'Italien' }),
  makeSubject({ id: 'philo', name: 'Philosophie' }),
];
const expertes = { id: 'mx', name: 'Maths expertes', firstYear: false, finalYear: true };

function items(grades: { subjectId: string; date: string; value: number; coef?: number }[]) {
  return gradeItems({
    grades: grades.map((g, i) => makeGrade({ id: `n${i}`, subjectId: g.subjectId, date: g.date, grade: { value: g.value, outOf: 20 }, coef: g.coef ?? 1 })),
    copies: [],
  });
}

describe('coefficients of the bac général', () => {
  it('adds up to 100: 40 of contrôle continu and 60 of exams (maths 2, grand oral 8 from session 2027)', () => {
    const lines = bacLines(undefined);
    const sum = (filter: (g: string) => boolean) => lines.filter((l) => filter(l.group)).reduce((s, l) => s + l.coef, 0);
    expect(sum(() => true)).toBe(100);
    expect(sum((g) => g === 'cc1' || g === 'cc2')).toBe(40);
    expect(lines.find((l) => l.id === 'maths-anticipee')!.coef).toBe(2);
    expect(lines.find((l) => l.id === 'grand-oral')!.coef).toBe(8);
    expect(lines.find((l) => l.id === 'spe1')!.coef).toBe(16);
  });

  it('counts an option 2 per year followed: maths expertes in terminale brings the total to 102', () => {
    const lines = bacLines({ options: [expertes] });
    expect(lines.reduce((s, l) => s + l.coef, 0)).toBe(102);
    expect(bacLines({ options: [{ ...expertes, firstYear: true }] }).reduce((s, l) => s + l.coef, 0)).toBe(104);
  });

  it('names the dropped specialty when it is known', () => {
    expect(bacLines({ droppedSpecialty: 'SES' }).find((l) => l.id === 'spe3-1re')!.label).toBe('Spécialité arrêtée (SES)');
  });
});

describe('linked subjects', () => {
  it('guesses the subjects from their names, maths expertes apart from the specialty', () => {
    const links = effectiveLinks(subjects, { options: [expertes] });
    expect(links).toMatchObject({ spe1: 'pc', spe2: 'maths', 'opt-mx': 'mx', hg: 'hg', lva: 'ang', lvb: 'ita', philo: 'philo' });
    expect(links.eps).toBeUndefined();
  });

  it('prefers the subject chosen in the settings, and ignores a deleted one', () => {
    expect(effectiveLinks(subjects, { links: { spe1: 'maths', spe2: 'pc' } })).toMatchObject({ spe1: 'maths', spe2: 'pc' });
    expect(effectiveLinks(subjects, { links: { hg: 'gone' } }).hg).toBeUndefined();
  });
});

describe('periods of the school year', () => {
  it('starts the school year on 1st August', () => {
    expect(schoolYearStart('2026-12-03')).toBe('2026-08-01');
    expect(schoolYearStart('2027-06-14')).toBe('2026-08-01');
    expect(schoolYearStart('2027-08-01')).toBe('2027-08-01');
  });

  it('cuts trimesters, semesters or the whole year', () => {
    expect(schoolPeriods(['2027-03-12', '2026-11-27'], TODAY)).toEqual([
      { label: '1er trimestre', start: '2026-08-01', end: '2026-11-27' },
      { label: '2e trimestre', start: '2026-11-28', end: '2027-03-12' },
      { label: '3e trimestre', start: '2027-03-13', end: '2027-07-31' },
    ]);
    expect(schoolPeriods(['2027-01-22'], TODAY).map((p) => p.label)).toEqual(['1er semestre', '2e semestre']);
    expect(schoolPeriods(undefined, TODAY)).toEqual([{ label: 'Année', start: '2026-08-01', end: '2027-07-31' }]);
    // A date of another school year is ignored.
    expect(schoolPeriods(['2025-12-01'], TODAY)).toHaveLength(1);
  });

  it('averages each period, then the periods (a period without a grade is left out)', () => {
    const periods = schoolPeriods(['2026-11-27', '2027-03-12'], TODAY);
    const year = subjectYear(
      items([
        { subjectId: 'pc', date: '2026-10-01', value: 10 },
        { subjectId: 'pc', date: '2026-11-20', value: 16, coef: 3 },
        { subjectId: 'pc', date: '2026-12-01', value: 12 },
        { subjectId: 'pc', date: '2026-06-01', value: 2 }, // last school year: not counted
      ]),
      'pc',
      periods,
    );
    expect(year.periods).toEqual([14.5, 12, null]);
    expect(year.annual).toBe(13.25);
    expect(year.count).toBe(3);
  });

  it('rounds a contrôle continu mark up to the tenth', () => {
    expect(roundUpTenth(14.23)).toBe(14.3);
    expect(roundUpTenth(14.3)).toBe(14.3);
    expect(roundUpTenth(19.99)).toBe(20);
  });
});

describe('projection and mention', () => {
  it('gives the mention of an average', () => {
    expect(mentionOf(7.99).label).toBe('Ajourné');
    expect(mentionOf(8).label).toBe('Rattrapage (second groupe)');
    expect(mentionOf(10).label).toBe('Admis');
    expect(mentionOf(12).label).toBe('Mention assez bien');
    expect(mentionOf(15.99).label).toBe('Mention bien');
    expect(mentionOf(16).label).toBe('Mention très bien');
    expect(mentionOf(18).label).toBe('Félicitations du jury');
  });

  it('has nothing to project without any mark', () => {
    const p = projectBac({ bac: undefined, subjects: [], items: [], today: TODAY });
    expect(p).toMatchObject({ total: 100, covered: 0, average: null, mention: null, next: null });
  });

  it('takes the known marks, then the targets, then the averages of terminale', () => {
    const bac = {
      options: [expertes],
      results: { 'fr-ecrit': 12, 'fr-oral': 15, 'maths-anticipee': 18 },
      targets: { 'grand-oral': 14, spe2: 17 },
    };
    const grades = items([
      { subjectId: 'pc', date: '2026-10-01', value: 13 },
      { subjectId: 'maths', date: '2026-10-01', value: 15 },
      { subjectId: 'mx', date: '2026-10-01', value: 11.04 },
      { subjectId: 'hg', date: '2026-10-01', value: 12 },
    ]);
    const p = projectBac({ bac, subjects, items: grades, today: TODAY });
    const line = (id: string) => p.lines.find((l) => l.id === id)!;
    expect(line('fr-ecrit')).toMatchObject({ value: 12, source: 'known' });
    expect(line('spe1')).toMatchObject({ value: 13, source: 'current', subjectId: 'pc' });
    expect(line('spe2')).toMatchObject({ value: 17, source: 'target' });
    expect(line('opt-mx-tle')).toMatchObject({ value: 11.1, source: 'current' });
    expect(line('hg-tle')).toMatchObject({ value: 12, source: 'current' });
    // Première not typed: supposed like terminale.
    expect(line('hg-1re')).toMatchObject({ value: 12, source: 'assumed' });
    expect(line('spe3-1re')).toMatchObject({ value: null, source: null });
    expect(line('spe1').weight).toBeCloseTo(16 / 102);

    const marks = [12 * 5, 15 * 5, 18 * 2, 13 * 16, 17 * 16, 14 * 8, 11.1 * 2, 12 * 3, 12 * 3];
    const covered = 5 + 5 + 2 + 16 + 16 + 8 + 2 + 3 + 3;
    expect(p.total).toBe(102);
    expect(p.covered).toBe(covered);
    expect(p.average).toBeCloseTo(marks.reduce((a, b) => a + b, 0) / covered);
    expect(p.knownAverage).toBeCloseTo((12 * 5 + 15 * 5 + 18 * 2) / 12);
    expect(p.mention!.label).toBe('Mention bien');
    expect(p.next).toMatchObject({ label: 'Mention très bien', at: 16 });
    // The heaviest line still open is the lever: a specialty.
    const lever = bestLever(p)!;
    expect(lever.line.coef).toBe(16);
    expect(lever.points).toBeCloseTo((p.next!.missing * covered) / 16);
  });
});

describe('settings of the bac', () => {
  it('types, changes and removes a mark, dropping an empty record', () => {
    const one = withMark(undefined, 'results', 'fr-ecrit', 12);
    expect(one).toEqual({ results: { 'fr-ecrit': 12 } });
    expect(withMark(one, 'results', 'fr-ecrit', null)).toEqual({});
  });

  it('accepts a full bac in the settings and refuses a mark over 20', () => {
    const bac = { periodEnds: ['2026-11-27', '2027-03-12'], links: { spe1: 'pc' }, results: { 'fr-oral': 15 }, options: [expertes], droppedSpecialty: 'SES' };
    expect(settingsSchema.safeParse({ ...DEFAULT_SETTINGS, bac }).success).toBe(true);
    expect(bacSettingsSchema.safeParse({ results: { 'fr-oral': 21 } }).success).toBe(false);
    expect(bacSettingsSchema.safeParse({ periodEnds: ['2026-11-27', '2027-03-12', '2027-05-01'] }).success).toBe(false);
  });
});

describe('bac kept by the data', () => {
  const bac = { results: { 'fr-ecrit': 12 }, options: [expertes] };

  it('migrates version 14 data to 15 without changing anything, and keeps a bac already set', () => {
    const v14 = { subjects: [makeSubject()], settings: { ...DEFAULT_SETTINGS, cycleTracking: true } };
    const result = migrate(v14, 14);
    expect(result.settings.bac).toBeUndefined();
    expect(result.settings.cycleTracking).toBe(true);
    expect(migrate({ settings: { ...DEFAULT_SETTINGS, bac } }, 15).settings.bac).toEqual(bac);
  });

  it('keeps the bac when an import brings settings that do not mention it', () => {
    const data = { ...createEmptyData(), settings: { ...DEFAULT_SETTINGS, bac } };
    expect(applyImport(data, { format: 'dashboard-import', version: 1, settings: { ...DEFAULT_SETTINGS } }).settings.bac).toEqual(bac);
  });
});
