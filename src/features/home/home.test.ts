import { describe, expect, it } from 'vitest';
import { makeChapter, makeDeadline, makeFiche, makeSession, makeSubject } from '../../test/fixtures';
import { subjectProgress, weekDots } from './home';

describe('main view figures', () => {
  const today = '2026-12-03'; // Thursday

  it('gives one dot per day of the week, Monday first, active when something was revised', () => {
    const week = weekDots(
      {
        studySessions: [
          makeSession({ id: 's1', date: '2026-11-30', durationMin: 30 }),
          makeSession({ id: 's2', date: '2026-11-30', durationMin: 15 }),
          makeSession({ id: 'old', date: '2026-11-29', durationMin: 60 }),
        ],
        fiches: [makeFiche({ reviewedOn: ['2026-12-02'] })],
        chapters: [makeChapter({ lastReviewedAt: '2026-12-02' })],
        deadlines: [
          makeDeadline({ id: 'ds', type: 'DS', date: '2026-12-04' }),
          makeDeadline({ id: 'oral', type: 'oral', date: '2026-12-05' }),
        ],
      },
      today,
    );
    expect(week.days.map((d) => d.date)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(week.days.map((d) => d.letter).join('')).toBe('LMMJVSD');
    expect(week.days.map((d) => d.active)).toEqual([true, false, true, false, false, false, false]);
    expect(week.days[0]).toMatchObject({ minutes: 45, reviews: 0 });
    expect(week.days[2]).toMatchObject({ minutes: 0, reviews: 2 });
    expect(week.days[3]).toMatchObject({ isToday: true, isFuture: false });
    expect(week.days[4]).toMatchObject({ exam: true, isFuture: true });
    expect(week.days[5].exam).toBe(false);
    expect(week.activeDays).toBe(2);
    expect(week.minutes).toBe(45);
  });

  it('measures each subject by its fiches and chapters mastered, leaving out empty subjects', () => {
    const maths = makeSubject({ id: 'maths', name: 'Maths' });
    const philo = makeSubject({ id: 'philo', name: 'Philosophie' });
    const empty = makeSubject({ id: 'vide', name: 'Vide' });
    const progress = subjectProgress({
      subjects: [maths, empty, philo],
      fiches: [
        makeFiche({ id: 'f1', subjectId: 'maths', status: 'maitrise' }),
        makeFiche({ id: 'f2', subjectId: 'maths', status: 'moyen' }),
        makeFiche({ id: 'f3', subjectId: 'philo', status: 'a_revoir' }),
      ],
      chapters: [makeChapter({ id: 'c1', subjectId: 'maths', status: 'maitrise' })],
    });
    expect(progress.map((p) => [p.subject.name, p.mastered, p.total])).toEqual([
      ['Maths', 2, 3],
      ['Philosophie', 0, 1],
    ]);
    expect(progress[0].ratio).toBeCloseTo(2 / 3);
  });
});
