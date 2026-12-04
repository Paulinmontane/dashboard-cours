// Estimated memory of a chapter (V3, Paulin's document). Pure functions, tested in memory.test.ts.
//
// Model: stability S in days and memory R(t) = 0.9^(t / S), t = days since the last study (90 % when t = S).
// The first study (or the day of the fiche when no revision was entered: « estimation ») starts S at 3 days;
// each later revision multiplies S by 1.3 (dur), 2.2 (moyen) or 3 (facile). Settings in memoryParams.ts.
import type { Chapter, Deadline, ReviewFeel } from '../../lib/schemas';
import { addDays, daysBetween, formatShortDate } from '../../lib/dates';
import { reviewDays } from '../revisions/revisions';
import { MEMORY_PARAMS, type MemoryParams } from './memoryParams';

/** A day of study: the fiche (`feel` null) or a revision with how it felt. */
export type StudyEvent = { date: string; feel: ReviewFeel | null };

/** How the revision of a day felt: the last one noted that day, else « moyen » (days checked before V3). */
export function reviewFeelOn(chapter: Pick<Chapter, 'reviewLog'>, date: string, params: MemoryParams = MEMORY_PARAMS): ReviewFeel {
  const entries = (chapter.reviewLog ?? []).filter((e) => e.date === date);
  return entries[entries.length - 1]?.feel ?? params.defaultFeel;
}

/** Days of study of a chapter up to `asOf` (included), oldest first: the day of its fiche and its revisions. */
export function studyEvents(chapter: Chapter, asOf: string, params: MemoryParams = MEMORY_PARAMS): StudyEvent[] {
  const reviews = reviewDays(chapter).filter((d) => d <= asOf);
  const events: StudyEvent[] = reviews.map((date) => ({ date, feel: reviewFeelOn(chapter, date, params) }));
  if (chapter.ficheDate && chapter.ficheDate <= asOf && !reviews.includes(chapter.ficheDate)) {
    events.push({ date: chapter.ficheDate, feel: null });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

export type MemoryState = {
  /** First day of study, and last one (t counts from it). */
  firstStudy: string;
  lastStudy: string;
  /** Stability S in days. */
  stability: number;
  /** Revisions entered (the fiche alone is not one). */
  reviews: number;
  /** No revision entered: only the day of the fiche is known (« estimation »). */
  estimate: boolean;
};

/** Where the memory of a chapter stands on `asOf`, or null when it was never studied (« à apprendre »). */
export function memoryState(chapter: Chapter, asOf: string, params: MemoryParams = MEMORY_PARAMS): MemoryState | null {
  const events = studyEvents(chapter, asOf, params);
  if (events.length === 0) return null;
  let stability = params.initialStability;
  // The first day starts S; every later day multiplies it (a fiche made after a revision counts as « moyen »).
  for (const event of events.slice(1)) stability *= params.factors[event.feel ?? params.defaultFeel];
  const reviews = events.filter((e) => e.feel !== null).length;
  return { firstStudy: events[0].date, lastStudy: events[events.length - 1].date, stability, reviews, estimate: reviews === 0 };
}

/** Estimated memory R from 0 to 1 on `date` (no new revision in between). */
export function retention(state: MemoryState, date: string, params: MemoryParams = MEMORY_PARAMS): number {
  const t = Math.max(0, daysBetween(state.lastStudy, date));
  return params.base ** (t / state.stability);
}

/** Days after the last study when R falls to `reviewAt` (80 %): S × ln(0.8) / ln(0.9). */
export function daysUntilReview(state: MemoryState, params: MemoryParams = MEMORY_PARAMS): number {
  return Math.ceil((state.stability * Math.log(params.reviewAt)) / Math.log(params.base));
}

/** Percentage shown on screen (0 to 100). */
export function percent(r: number): number {
  return Math.round(Math.min(1, Math.max(0, r)) * 100);
}

export type ChapterStatus = 'fiche_a_faire' | 'fiche_faite' | 'en_revision';

export const CHAPTER_STATUS_LABELS: Record<ChapterStatus, string> = {
  fiche_a_faire: 'Fiche à faire',
  fiche_faite: 'Fiche faite',
  en_revision: 'En révision',
};

export type ChapterMemory = {
  status: ChapterStatus;
  state: MemoryState | null;
  /** Memory today, null when never studied. */
  today: number | null;
  /** The next DS (today included) that has this chapter on its program. */
  exam?: Deadline;
  /** Memory on the day of that DS without any new revision. */
  atExam: number | null;
  /** Next advised revision (R = 80 %, never after the day before the DS), null when never studied. */
  nextReview: string | null;
  /** That day is already past: to revise today. */
  overdue: boolean;
};

/** « Fiche à faire », « fiche faite » or « en révision » (at least one revision entered). */
export function chapterStatus(chapter: Chapter): ChapterStatus {
  if (reviewDays(chapter).length > 0) return 'en_revision';
  return chapter.ficheDate ? 'fiche_faite' : 'fiche_a_faire';
}

/** The next DS of a chapter: the soonest deadline from today on whose program lists it. */
export function nextExamOf(chapterId: string, deadlines: readonly Deadline[], today: string): Deadline | undefined {
  return deadlines
    .filter((d) => d.date >= today && (d.chapterIds ?? []).includes(chapterId))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? ''))[0];
}

/** Everything the screens show about the memory of a chapter. */
export function chapterMemory(chapter: Chapter, deadlines: readonly Deadline[], today: string, params: MemoryParams = MEMORY_PARAMS): ChapterMemory {
  const state = memoryState(chapter, today, params);
  const exam = nextExamOf(chapter.id, deadlines, today);
  const status = chapterStatus(chapter);
  if (!state) return { status, state, today: null, exam, atExam: null, nextReview: null, overdue: false };
  let next = addDays(state.lastStudy, daysUntilReview(state, params));
  // Never after the day before the DS (J-1), and never in the past.
  if (exam && next > addDays(exam.date, -1)) next = addDays(exam.date, -1);
  const overdue = next < today;
  if (next < today) next = today;
  return {
    status,
    state,
    today: retention(state, today, params),
    exam,
    atExam: exam ? retention(state, exam.date, params) : null,
    nextReview: next,
    overdue,
  };
}

export type SubjectMemory = { average: number | null; studied: number; total: number; weak: number };

/** Mean memory today of the chapters of a subject that were studied, and how many are under 60 %. */
export function subjectMemory(chapters: readonly Chapter[], today: string, params: MemoryParams = MEMORY_PARAMS): SubjectMemory {
  const values = chapters.flatMap((c) => {
    const state = memoryState(c, today, params);
    return state ? [retention(state, today, params)] : [];
  });
  return {
    average: values.length > 0 ? values.reduce((sum, r) => sum + r, 0) / values.length : null,
    studied: values.length,
    total: chapters.length,
    weak: values.filter((r) => r < params.weakBelow).length,
  };
}

/** « aujourd’hui », « demain » or « le jeu. 10 déc. ». */
export function dayWord(date: string, today: string): string {
  if (date === today) return 'aujourd’hui';
  if (date === addDays(today, 1)) return 'demain';
  return `le ${formatShortDate(date)}`;
}
