import { describe, expect, it } from 'vitest';
import { makeDeadline, makeFiche } from '../test/fixtures';
import { deadlineReadiness, statusBreakdown } from './stats';

describe('deadlineReadiness', () => {
  const fiches = [
    makeFiche({ id: 'f1', subjectId: 's1', status: 'maitrise' }),
    makeFiche({ id: 'f2', subjectId: 's1', status: 'moyen' }),
    makeFiche({ id: 'f3', subjectId: 's1', status: 'maitrise' }),
    makeFiche({ id: 'f4', subjectId: 's2', status: 'maitrise' }),
  ];

  it('counts the mastered fiches of an explicit scope', () => {
    expect(deadlineReadiness(makeDeadline({ subjectId: 's1', ficheIds: ['f1', 'f2'] }), fiches)).toEqual({ mastered: 1, total: 2, ratio: 0.5, unit: 'fiche' });
  });

  it('uses every fiche of the subject when the scope is empty', () => {
    expect(deadlineReadiness(makeDeadline({ subjectId: 's1', ficheIds: [] }), fiches)).toMatchObject({ mastered: 2, total: 3 });
  });

  it('counts the mastered chapters of a program', () => {
    const chapters = [
      { id: 'ch3', subjectId: 's1', title: 'Suites', contentMd: '', status: 'maitrise' as const },
      { id: 'ch4', subjectId: 's1', title: 'Dérivation', contentMd: '', status: 'moyen' as const },
      { id: 'ch5', subjectId: 's1', title: 'Hors programme', contentMd: '', status: 'maitrise' as const },
    ];
    expect(deadlineReadiness(makeDeadline({ subjectId: 's1', chapterIds: ['ch3', 'ch4'] }), fiches, chapters)).toEqual({
      mastered: 1,
      total: 2,
      ratio: 0.5,
      unit: 'chapitre',
    });
  });

  it('is zero without any fiche', () => {
    expect(deadlineReadiness(makeDeadline({ subjectId: 's9', ficheIds: [] }), fiches)).toEqual({ mastered: 0, total: 0, ratio: 0, unit: 'fiche' });
  });
});

describe('statusBreakdown', () => {
  it('counts fiches by status', () => {
    expect(
      statusBreakdown([makeFiche({ id: 'a', status: 'a_revoir' }), makeFiche({ id: 'b', status: 'a_revoir' }), makeFiche({ id: 'c', status: 'maitrise' })]),
    ).toEqual({ a_revoir: 2, moyen: 0, maitrise: 1, total: 3 });
  });
});
