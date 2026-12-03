import { describe, expect, it } from 'vitest';
import { makeChapter, makeDeadline, makeFiche, makeSession, makeSubject } from '../../test/fixtures';
import { subjectMemories, weekDots } from './home';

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

  it('gives the mean memory of each subject over its chapters studied, leaving out subjects never studied', () => {
    const maths = makeSubject({ id: 'maths', name: 'Maths' });
    const philo = makeSubject({ id: 'philo', name: 'Philosophie' });
    const empty = makeSubject({ id: 'vide', name: 'Vide' });
    const lines = subjectMemories(
      {
        subjects: [maths, empty, philo],
        chapters: [
          makeChapter({ id: 'c1', subjectId: 'maths', reviewedOn: [today] }),
          makeChapter({ id: 'c2', subjectId: 'maths', reviewedOn: ['2026-11-25'] }),
          makeChapter({ id: 'c3', subjectId: 'maths' }),
          makeChapter({ id: 'c4', subjectId: 'philo', ficheDate: '2026-11-01' }),
          makeChapter({ id: 'c5', subjectId: 'vide' }),
        ],
      },
      today,
    );
    expect(lines.map((l) => [l.subject.name, l.studied, l.total, l.weak])).toEqual([
      ['Maths', 2, 3, 0],
      ['Philosophie', 1, 1, 1],
    ]);
    // 25 November, S = 3: about 74 % on 3 December; today: 100 %.
    expect(lines[0].average).toBeCloseTo((1 + 0.9 ** (8 / 3)) / 2, 10);
  });
});
