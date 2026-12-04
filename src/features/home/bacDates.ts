// Countdowns of the Bac and the Grand oral, shown quietly in the header of the main view. Pure.
import { daysBetween, formatLongDate } from '../../lib/dates';
import type { Deadline } from '../../lib/schemas';
import { normalizeText } from '../command/commands';

// Source: Bulletin officiel spécial du 25 août 2026, relayé par L'Etudiant et Diplomeo : philosophie le lundi
// 14 juin 2027 (début du bac), Grand oral entre le lundi 21 juin et le vendredi 2 juillet 2027 (date exacte
// sur la convocation).
export const BAC_START = '2027-06-14';
export const GRAND_ORAL_FROM = '2027-06-21';
export const GRAND_ORAL_TO = '2027-07-02';

function plural(days: number): string {
  return `${days} jour${days > 1 ? 's' : ''}`;
}

/**
 * The upcoming deadline titled « grand oral » (case and accents ignored), soonest first, today included.
 * A « Grand oral blanc » is a practice, not the real one: it is left out.
 */
export function grandOralDeadline(deadlines: readonly Deadline[], today: string): Deadline | undefined {
  return deadlines
    .filter((d) => {
      const title = normalizeText(d.title);
      return d.date >= today && title.includes('grand oral') && !title.includes('blanc');
    })
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}

/** « 21 juin » (no weekday, no year). */
function dayAndMonth(date: string): string {
  return formatLongDate(date).split(' ').slice(1, 3).join(' ');
}

/**
 * « Bac dans 193 jours · Grand oral à partir du 21 juin ». The Grand oral becomes « dans N jours » when a deadline
 * of that name exists. A part is dropped once its date is past; null when both are.
 */
export function bacCountdownLine(deadlines: readonly Deadline[], today: string): string | null {
  const parts: string[] = [];
  const bacDays = daysBetween(today, BAC_START);
  if (bacDays > 0) parts.push(`Bac dans ${plural(bacDays)}`);
  else if (bacDays === 0) parts.push('Bac aujourd’hui');

  const oral = grandOralDeadline(deadlines, today);
  if (oral) {
    const days = daysBetween(today, oral.date);
    parts.push(days === 0 ? 'Grand oral aujourd’hui' : `Grand oral dans ${plural(days)}`);
  } else if (daysBetween(today, GRAND_ORAL_TO) >= 0) {
    // Before the window: « à partir du 21 juin »; inside it: the window is open until the 2 July.
    parts.push(daysBetween(today, GRAND_ORAL_FROM) > 0 ? `Grand oral à partir du ${dayAndMonth(GRAND_ORAL_FROM)}` : `Grand oral jusqu’au ${dayAndMonth(GRAND_ORAL_TO)}`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}
