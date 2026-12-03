import { describe, expect, it } from 'vitest';
import { chapterSchema } from '../../lib/schemas';
import { makeChapter, makeDeadline } from '../../test/fixtures';
import { reviewCount } from '../revisions/revisions';
import { reviewHistory, withFicheDate, withLoggedReview, withoutReviewOn } from './journal';
import {
  chapterMemory,
  chapterStatus,
  daysUntilReview,
  memoryState,
  percent,
  retention,
  reviewFeelOn,
  studyEvents,
  subjectMemory,
} from './memory';
import { MEMORY_PARAMS } from './memoryParams';

describe('estimated memory (Paulin’s examples)', () => {
  const studied = makeChapter({ id: 'ch10', reviewedOn: ['2026-11-25'], lastReviewedAt: '2026-11-25' });

  it('study on 25 November with S = 3: about 78 % on 2 December and 63 % on 8 December', () => {
    const state = memoryState(studied, '2026-12-08')!;
    expect(state.stability).toBe(3);
    expect(retention(state, '2026-12-02')).toBeCloseTo(0.782, 3);
    expect(percent(retention(state, '2026-12-02'))).toBe(78);
    expect(retention(state, '2026-12-08')).toBeCloseTo(0.633, 3);
    expect(percent(retention(state, '2026-12-08'))).toBe(63);
  });

  it('a « moyen » revision on 3 December gives S = 6.6 and about 92 % on 8 December', () => {
    const revised = withLoggedReview(studied, { date: '2026-12-03', feel: 'moyen' });
    const state = memoryState(revised, '2026-12-08')!;
    expect(state.stability).toBeCloseTo(6.6, 10);
    expect(retention(state, '2026-12-08')).toBeCloseTo(0.923, 3);
    expect(percent(retention(state, '2026-12-08'))).toBe(92);
  });

  it('is 90 % exactly when t = S, and 100 % on the day of the study', () => {
    const state = memoryState(studied, '2026-12-08')!;
    expect(retention(state, '2026-11-28')).toBeCloseTo(0.9, 10);
    expect(retention(state, '2026-11-25')).toBe(1);
  });

  it('multiplies S by 1.3, 2.2 or 3 depending on how the revision felt', () => {
    for (const [feel, factor] of [['dur', 1.3], ['moyen', 2.2], ['facile', 3]] as const) {
      const chapter = withLoggedReview(studied, { date: '2026-12-01', feel });
      expect(memoryState(chapter, '2026-12-08')!.stability).toBeCloseTo(3 * factor, 10);
    }
    const twice = withLoggedReview(withLoggedReview(studied, { date: '2026-12-01', feel: 'facile' }), { date: '2026-12-05', feel: 'dur' });
    expect(memoryState(twice, '2026-12-08')!.stability).toBeCloseTo(3 * 3 * 1.3, 10);
  });

  it('keeps all its settings in one file', () => {
    expect(MEMORY_PARAMS).toMatchObject({ base: 0.9, initialStability: 3, factors: { dur: 1.3, moyen: 2.2, facile: 3 }, reviewAt: 0.8 });
  });
});

describe('days of study of a chapter', () => {
  it('starts with the fiche when no revision was entered, and calls it an estimate', () => {
    const chapter = makeChapter({ ficheDate: '2026-11-25' });
    expect(studyEvents(chapter, '2026-12-08')).toEqual([{ date: '2026-11-25', feel: null }]);
    expect(memoryState(chapter, '2026-12-08')).toMatchObject({ stability: 3, estimate: true, reviews: 0 });
    expect(percent(retention(memoryState(chapter, '2026-12-08')!, '2026-12-02'))).toBe(78);
  });

  it('counts a day checked before V3 as « moyen », and the fiche then the revisions', () => {
    const chapter = makeChapter({ ficheDate: '2026-11-25', reviewedOn: ['2026-12-03'], lastReviewedAt: '2026-12-03' });
    expect(reviewFeelOn(chapter, '2026-12-03')).toBe('moyen');
    expect(memoryState(chapter, '2026-12-08')).toMatchObject({ stability: 3 * 2.2, estimate: false, reviews: 1, firstStudy: '2026-11-25' });
  });

  it('counts the fiche and a revision of the same day once', () => {
    const chapter = withLoggedReview(makeChapter({ ficheDate: '2026-11-25' }), { date: '2026-11-25', feel: 'facile' });
    expect(studyEvents(chapter, '2026-12-08')).toEqual([{ date: '2026-11-25', feel: 'facile' }]);
    expect(memoryState(chapter, '2026-12-08')!.stability).toBe(3);
  });

  it('ignores days after the date asked (a revision typed in the future)', () => {
    const chapter = makeChapter({ reviewedOn: ['2026-11-25', '2026-12-20'] });
    expect(memoryState(chapter, '2026-12-08')).toMatchObject({ lastStudy: '2026-11-25', stability: 3 });
  });

  it('has no memory for a chapter never studied (« à apprendre »)', () => {
    expect(memoryState(makeChapter(), '2026-12-08')).toBeNull();
  });
});

describe('what a chapter shows', () => {
  const today = '2026-12-03';

  it('gives the memory today, at the next DS and the next advised revision (80 %, never after J-1)', () => {
    const chapter = withLoggedReview(makeChapter({ id: 'ch10', reviewedOn: ['2026-11-25'] }), { date: '2026-12-03', feel: 'moyen' });
    const ds = makeDeadline({ id: 'ds', date: '2026-12-08', chapterIds: ['ch10'] });
    const memory = chapterMemory(chapter, [ds, makeDeadline({ id: 'other', date: '2026-12-05', chapterIds: ['autre'] })], today);
    expect(memory.status).toBe('en_revision');
    expect(memory.today).toBe(1);
    expect(memory.exam?.id).toBe('ds');
    expect(percent(memory.atExam!)).toBe(92);
    // 80 % after ceil(6.6 × 2.118) = 14 days, i.e. 17 December: brought back to the day before the DS.
    expect(daysUntilReview(memory.state!)).toBe(14);
    expect(memory.nextReview).toBe('2026-12-07');
    expect(memory.overdue).toBe(false);

    const free = chapterMemory(chapter, [], today);
    expect(free.nextReview).toBe('2026-12-17');
    expect(free.atExam).toBeNull();
  });

  it('asks for today when the advised day is past', () => {
    const chapter = makeChapter({ reviewedOn: ['2026-11-01'] });
    const memory = chapterMemory(chapter, [], today);
    expect(memory).toMatchObject({ nextReview: today, overdue: true });
    expect(percent(memory.today!)).toBe(33);
  });

  it('shows no percentage for a chapter of a DS never studied', () => {
    const memory = chapterMemory(makeChapter({ id: 'ch11' }), [makeDeadline({ date: '2026-12-08', chapterIds: ['ch11'] })], today);
    expect(memory).toMatchObject({ status: 'fiche_a_faire', today: null, atExam: null, nextReview: null });
    expect(memory.exam).toBeDefined();
  });

  it('knows the three states of a chapter', () => {
    expect(chapterStatus(makeChapter())).toBe('fiche_a_faire');
    expect(chapterStatus(makeChapter({ ficheDate: '2026-11-25' }))).toBe('fiche_faite');
    expect(chapterStatus(makeChapter({ ficheDate: '2026-11-25', reviewedOn: ['2026-11-30'] }))).toBe('en_revision');
    expect(chapterStatus(makeChapter({ lastReviewedAt: '2026-11-30' }))).toBe('en_revision');
  });

  it('averages the memory of the chapters studied in a subject and counts the weak ones', () => {
    const chapters = [
      makeChapter({ id: 'a', reviewedOn: [today] }),
      makeChapter({ id: 'b', reviewedOn: ['2026-11-01'] }),
      makeChapter({ id: 'c' }),
    ];
    const memory = subjectMemory(chapters, today);
    expect(memory.studied).toBe(2);
    expect(memory.total).toBe(3);
    expect(memory.weak).toBe(1);
    expect(memory.average).toBeCloseTo((1 + 0.9 ** (32 / 3)) / 2, 10);
    expect(subjectMemory([makeChapter()], today).average).toBeNull();
  });
});

describe('revision journal', () => {
  it('notes a past revision with its feeling, once per day, in the days the app already counts', () => {
    let chapter = makeChapter();
    chapter = withLoggedReview(chapter, { date: '2026-11-25', feel: 'dur', kind: 'exercices' });
    chapter = withLoggedReview(chapter, { date: '2026-12-03', feel: 'moyen' });
    chapter = withLoggedReview(chapter, { date: '2026-11-25', feel: 'facile' });
    expect(chapter.reviewedOn).toEqual(['2026-11-25', '2026-12-03']);
    expect(chapter.lastReviewedAt).toBe('2026-12-03');
    expect(chapter.reviewLog).toEqual([
      { date: '2026-11-25', feel: 'facile' },
      { date: '2026-12-03', feel: 'moyen' },
    ]);
    expect(reviewCount(chapter)).toBe(2);
    expect(chapterSchema.safeParse(chapter).success).toBe(true);
  });

  it('removes a revision and its feeling, and leaves no empty field', () => {
    const chapter = withLoggedReview(makeChapter(), { date: '2026-11-25', feel: 'dur' });
    const removed = withoutReviewOn(chapter, '2026-11-25');
    expect(removed).toEqual(makeChapter());
    expect(withoutReviewOn(removed, '2026-11-25')).toBe(removed);
  });

  it('sets and removes the day of the fiche', () => {
    const chapter = withFicheDate(makeChapter(), '2026-11-25');
    expect(chapter.ficheDate).toBe('2026-11-25');
    expect(withFicheDate(chapter, undefined)).toEqual(makeChapter());
  });

  it('lists the revisions most recent first, days checked before V3 as « moyen » not noted', () => {
    const chapter = withLoggedReview(makeChapter({ reviewedOn: ['2026-11-20'] }), { date: '2026-12-01', feel: 'facile', kind: 'relu' });
    expect(reviewHistory(chapter)).toEqual([
      { date: '2026-12-01', feel: 'facile', kind: 'relu', noted: true },
      { date: '2026-11-20', feel: 'moyen', noted: false },
    ]);
  });

  it('rejects a feeling that does not exist', () => {
    expect(chapterSchema.safeParse(makeChapter({ reviewLog: [{ date: '2026-12-01', feel: 'bof' as 'dur' }] })).success).toBe(false);
    expect(chapterSchema.safeParse(makeChapter({ ficheDate: '25/11/2026' })).success).toBe(false);
  });
});
