// The revision journal of a chapter (V3): pure transforms, saved with `upsertChapter`.
// A revision is a day of `reviewedOn` (what the rest of the app already counts) plus, in `reviewLog`, how it felt.
import type { Chapter, ReviewEntry } from '../../lib/schemas';
import { withReview } from '../revisions/revisions';

function withLog<T extends Pick<Chapter, 'reviewLog'>>(chapter: T, log: ReviewEntry[]): T {
  const { reviewLog: _old, ...rest } = chapter;
  void _old;
  return (log.length > 0 ? { ...rest, reviewLog: log } : rest) as T;
}

/** Notes a revision (today or a past day): the day counts as revised and keeps the feeling given. */
export function withLoggedReview(chapter: Chapter, entry: ReviewEntry): Chapter {
  const reviewed = withReview(chapter, entry.date, true);
  const log = (reviewed.reviewLog ?? []).filter((e) => e.date !== entry.date);
  const clean: ReviewEntry = entry.kind ? { date: entry.date, feel: entry.feel, kind: entry.kind } : { date: entry.date, feel: entry.feel };
  return withLog(reviewed, [...log, clean].sort((a, b) => a.date.localeCompare(b.date)));
}

/** Removes the revision of a day (checked by mistake): the day and its feeling go. */
export function withoutReviewOn<T extends Chapter>(chapter: T, date: string): T {
  const unchecked = withReview(chapter, date, false);
  const log = (unchecked.reviewLog ?? []).filter((e) => e.date !== date);
  if (unchecked === chapter && log.length === (chapter.reviewLog ?? []).length) return chapter;
  return withLog(unchecked, log);
}

/** Sets (or removes, with `undefined`) the day the fiche of the chapter was made. */
export function withFicheDate(chapter: Chapter, date: string | undefined): Chapter {
  const { ficheDate: _old, ...rest } = chapter;
  void _old;
  return date ? { ...rest, ficheDate: date } : rest;
}

/** The revisions of a chapter, most recent first, with how they felt (« moyen » for the days checked before V3). */
export function reviewHistory(chapter: Chapter): (ReviewEntry & { noted: boolean })[] {
  const log = new Map((chapter.reviewLog ?? []).map((e) => [e.date, e]));
  const days = new Set([...(chapter.reviewedOn ?? []), ...(chapter.lastReviewedAt ? [chapter.lastReviewedAt] : [])]);
  return [...days]
    .sort((a, b) => b.localeCompare(a))
    .map((date) => {
      const entry = log.get(date);
      return entry ? { ...entry, noted: true } : { date, feel: 'moyen' as const, noted: false };
    });
}

export const FEEL_LABELS: Record<ReviewEntry['feel'], string> = { facile: 'Facile', moyen: 'Moyen', dur: 'Dur' };
export const KIND_LABELS: Record<NonNullable<ReviewEntry['kind']>, string> = { relu: 'Relu', exercices: 'Exercices', ds_blanc: 'DS blanc' };
