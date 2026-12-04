// « Moyennes » : les contrôles passés dont la note n'est pas encore saisie (bouton « Saisir la note »).
// Fonction pure : `today` est toujours donné.
import { daysBetween } from '../../lib/dates';
import type { Copy, Deadline, DeadlineType, GradeEntry } from '../../lib/schemas';
import { gradedCopyOf } from '../tracking/tracking';

/** Les échéances qui donnent une note (pas « Autre »). */
const GRADED_TYPES: readonly DeadlineType[] = ['DS', 'composition', 'bac_blanc', 'evaluation', 'oral'];

/** Au-delà, on suppose que la note a été oubliée exprès : on ne la réclame plus. */
export const TO_ENTER_DAYS = 45;

/**
 * Contrôles passés (aujourd'hui compris, depuis moins de `TO_ENTER_DAYS` jours) sans note saisie et sans copie corrigée,
 * du plus récent au plus ancien.
 */
export function deadlinesToEnter(
  data: { deadlines: readonly Deadline[]; grades: readonly GradeEntry[]; copies: readonly Copy[] },
  today: string,
  limit = 3,
): Deadline[] {
  const entered = new Set(data.grades.map((g) => g.deadlineId).filter((id): id is string => id !== undefined));
  return data.deadlines
    .filter(
      (d) =>
        GRADED_TYPES.includes(d.type) &&
        d.date <= today &&
        daysBetween(d.date, today) <= TO_ENTER_DAYS &&
        !entered.has(d.id) &&
        gradedCopyOf(data.copies, d.id) === undefined,
    )
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'fr'))
    .slice(0, limit);
}
