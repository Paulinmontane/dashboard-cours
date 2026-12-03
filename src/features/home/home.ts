// Figures of the main view (V3, Paulin's mock-up): « Cette semaine » (one dot per day) and « Matières »
// (thin bars). Pure functions, computed from the existing data only (nothing stored).
import type { Chapter, Deadline, Fiche, StudySession, Subject } from '../../lib/schemas';
import { addDays, startOfWeek } from '../../lib/dates';
import { EXAM_TYPES, reviewDays } from '../revisions/revisions';

export const WEEK_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

export type DayDot = {
  date: string;
  letter: string;
  /** Something was revised that day: a study session, or a fiche or chapter checked as revised. */
  active: boolean;
  minutes: number;
  /** Fiches and chapters checked as revised that day. */
  reviews: number;
  /** A DS (DS, composition, bac blanc) falls on that day. */
  exam: boolean;
  isToday: boolean;
  isFuture: boolean;
};

export type WeekDots = { days: DayDot[]; activeDays: number; minutes: number };

/** The seven days of the current week (Monday first), each with what was done. */
export function weekDots(
  data: { studySessions: readonly StudySession[]; fiches: readonly Fiche[]; chapters: readonly Chapter[]; deadlines: readonly Deadline[] },
  today: string,
): WeekDots {
  const monday = startOfWeek(today);
  const reviewsByDay = new Map<string, number>();
  for (const item of [...data.fiches, ...data.chapters]) {
    for (const day of reviewDays(item)) reviewsByDay.set(day, (reviewsByDay.get(day) ?? 0) + 1);
  }
  const days = WEEK_LETTERS.map((letter, index): DayDot => {
    const date = addDays(monday, index);
    const minutes = data.studySessions.filter((s) => s.date === date).reduce((sum, s) => sum + s.durationMin, 0);
    const reviews = reviewsByDay.get(date) ?? 0;
    return {
      date,
      letter,
      active: minutes > 0 || reviews > 0,
      minutes,
      reviews,
      exam: data.deadlines.some((d) => d.date === date && EXAM_TYPES.includes(d.type)),
      isToday: date === today,
      isFuture: date > today,
    };
  });
  return {
    days,
    activeDays: days.filter((d) => d.active).length,
    minutes: days.reduce((sum, d) => sum + d.minutes, 0),
  };
}

export type SubjectProgress = { subject: Subject; mastered: number; total: number; ratio: number };

/**
 * Progress of each subject: its fiches and chapters marked « maîtrisé », out of all of them. Subjects without
 * any fiche or chapter are left out. In the order of the subjects.
 */
export function subjectProgress(data: { subjects: readonly Subject[]; fiches: readonly Fiche[]; chapters: readonly Chapter[] }): SubjectProgress[] {
  return data.subjects
    .map((subject) => {
      const units = [...data.fiches, ...data.chapters].filter((u) => u.subjectId === subject.id);
      const mastered = units.filter((u) => u.status === 'maitrise').length;
      return { subject, mastered, total: units.length, ratio: units.length > 0 ? mastered / units.length : 0 };
    })
    .filter((p) => p.total > 0);
}
