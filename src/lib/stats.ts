// Figures shown by the V2 charts and counters, computed from the existing data only (nothing stored).
import type { Chapter, Deadline, Fiche, FicheStatus } from './schemas';
import { scopeFiches } from '../features/deadlines/deadlines';

export type Readiness = { mastered: number; total: number; ratio: number; unit: 'fiche' | 'chapitre' };

/** Preparation of a deadline: chapters on its program (or fiches of its scope) already mastered. */
export function deadlineReadiness(deadline: Deadline, fiches: Fiche[], chapters: Chapter[] = []): Readiness {
  if (deadline.chapterIds && deadline.chapterIds.length > 0) {
    const ids = new Set(deadline.chapterIds);
    const program = chapters.filter((c) => ids.has(c.id));
    const done = program.filter((c) => c.status === 'maitrise').length;
    return { mastered: done, total: program.length, ratio: program.length > 0 ? done / program.length : 0, unit: 'chapitre' };
  }
  const scope = scopeFiches(deadline, fiches);
  const mastered = scope.filter((f) => f.status === 'maitrise').length;
  return { mastered, total: scope.length, ratio: scope.length > 0 ? mastered / scope.length : 0, unit: 'fiche' };
}

export type StatusBreakdown = Record<FicheStatus, number> & { total: number };

/** Fiches by status (« À revoir », « Moyen », « Maîtrisée ») and in total. */
export function statusBreakdown(fiches: Fiche[]): StatusBreakdown {
  const counts: StatusBreakdown = { a_revoir: 0, moyen: 0, maitrise: 0, total: fiches.length };
  for (const fiche of fiches) counts[fiche.status]++;
  return counts;
}
