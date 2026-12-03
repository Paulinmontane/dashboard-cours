// « Écran de veille de DS » (V3): the evening before a DS, the main view turns into a calm screen. The pure rules,
// and the two small pieces of browser storage (the switch, and the check-list of each DS). Both live in their own
// localStorage keys, outside the data store: never exported, never synchronized, like the theme.
import { addDays, todayLocal } from '../../lib/dates';
import type { Deadline } from '../../lib/schemas';
import { EXAM_TYPES } from '../revisions/revisions';

/** The screen starts at 17:00 the day before, and ends at midnight (the DS is then « today »). */
export const EVE_FROM_HOUR = 17;

/** `off` = switched off in the settings; anything else (or nothing) = on. */
export const VEILLE_KEY = 'dashboard-cours:veille';
/** Check-list of one DS: `dashboard-cours:veille:<id of the DS>`. */
export const VEILLE_CHECKS_KEY_PREFIX = 'dashboard-cours:veille:';
/** « Voir le tableau de bord »: the day it was chosen (session storage, so it lasts for this tab only). */
export const VEILLE_HIDDEN_KEY = 'dashboard-cours:veille-masquee';

export const EVE_CHECKLIST = [
  { id: 'fiche', label: 'Fiche relue' },
  { id: 'formules', label: 'Formules revues' },
  { id: 'calculatrice', label: 'Calculatrice chargée' },
  { id: 'materiel', label: 'Matériel prêt' },
  { id: 'coucher', label: 'Coucher à une heure raisonnable' },
] as const;

/**
 * The DS (DS, composition, bac blanc) of tomorrow, when it is 17:00 or later today; soonest first. Nothing before
 * 17:00, at midnight (the DS is then today), or for a DS of the day after tomorrow.
 */
export function eveOfExam(deadlines: readonly Deadline[], now: Date = new Date()): Deadline[] {
  if (now.getHours() < EVE_FROM_HOUR) return [];
  const tomorrow = addDays(todayLocal(now), 1);
  return deadlines
    .filter((d) => EXAM_TYPES.includes(d.type) && d.date === tomorrow)
    .sort((a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99') || a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' }));
}

/** « 08:00 » becomes « 8 h 00 ». */
export function formatEveTime(time: string): string {
  const [hour, minute] = time.split(':');
  return `${Number(hour)} h ${minute}`;
}

/** « de maths », « d’histoire »: the subject after a type. */
export function ofSubject(name: string): string {
  const lower = name.trim().charAt(0).toLowerCase() + name.trim().slice(1);
  return /^[aeiouyhàâéèêëîïôöùûü]/i.test(lower) ? `d’${lower}` : `de ${lower}`;
}

/** « Demain, DS de maths » (the type is in lower case unless it is « DS »). */
export function eveTitle(typeLabel: string, subjectName: string | undefined): string {
  const type = typeLabel === 'DS' ? typeLabel : typeLabel.toLowerCase();
  return `Demain, ${type}${subjectName ? ` ${ofSubject(subjectName)}` : ''}`;
}

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem' | 'removeItem'>;

function local(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

function session(): Storage | undefined {
  try {
    return typeof sessionStorage === 'undefined' ? undefined : sessionStorage;
  } catch {
    return undefined;
  }
}

/** Whether the screen is switched on (it is, unless the stored value is `off`). */
export function readVeilleEnabled(storage: ReadableStorage | undefined = local()): boolean {
  try {
    return storage?.getItem(VEILLE_KEY) !== 'off';
  } catch {
    return true;
  }
}

/** Remembers the switch. Never throws. */
export function writeVeilleEnabled(enabled: boolean, storage: WritableStorage | undefined = local()): void {
  try {
    if (enabled) storage?.removeItem(VEILLE_KEY);
    else storage?.setItem(VEILLE_KEY, 'off');
  } catch {
    // Private mode: the choice is not kept.
  }
}

/** The ticked items of the check-list of a DS (unknown or broken values are ignored). */
export function readEveChecks(deadlineId: string, storage: ReadableStorage | undefined = local()): string[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(`${VEILLE_CHECKS_KEY_PREFIX}${deadlineId}`) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return EVE_CHECKLIST.map((item) => item.id).filter((id) => parsed.includes(id));
  } catch {
    return [];
  }
}

/** Remembers the ticked items of a DS. Never throws. */
export function writeEveChecks(deadlineId: string, checked: readonly string[], storage: WritableStorage | undefined = local()): void {
  try {
    if (checked.length > 0) storage?.setItem(`${VEILLE_CHECKS_KEY_PREFIX}${deadlineId}`, JSON.stringify(checked));
    else storage?.removeItem(`${VEILLE_CHECKS_KEY_PREFIX}${deadlineId}`);
  } catch {
    // Private mode: the ticks are for this visit only.
  }
}

/** The evening screen was put aside for this evening (« Voir le tableau de bord »), identified by the day. */
export function readEveHidden(day: string, storage: ReadableStorage | undefined = session()): boolean {
  try {
    return storage?.getItem(VEILLE_HIDDEN_KEY) === day;
  } catch {
    return false;
  }
}

export function writeEveHidden(day: string, storage: WritableStorage | undefined = session()): void {
  try {
    storage?.setItem(VEILLE_HIDDEN_KEY, day);
  } catch {
    // Without session storage the choice lasts until the next change of page.
  }
}
