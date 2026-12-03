// Greetings of the welcome screen (V3, Paulin's document): seven moments of the day, three variants each.
// This file is meant to be edited by hand: change a sentence, add a variant, nothing else to touch.
// `{prénom}` is replaced by the first name. Tone: friendly, never childish.
import type { Deadline } from '../../lib/schemas';
import { daysBetween, isWeekendDate } from '../../lib/dates';

export type GreetingVariant = { title: string; subtitle: string };
export type GreetingSlot = { from: number; to: number; variants: GreetingVariant[] };

/** Moments of the day: `from` included, `to` excluded, in hours (22 h – 1 h wraps around midnight). */
export const GREETING_SLOTS: GreetingSlot[] = [
  {
    from: 5,
    to: 11,
    variants: [
      { title: 'Bonjour {prénom}', subtitle: 'Bien dormi ?' },
      { title: 'Bonjour {prénom}', subtitle: 'Une nouvelle journée commence.' },
      { title: 'Salut {prénom}', subtitle: 'Un café, et on y va ?' },
    ],
  },
  {
    from: 11,
    to: 14,
    variants: [
      { title: 'Bon appétit {prénom}', subtitle: 'Petite faim ? Profites-en avant de t’y remettre.' },
      { title: 'Bon appétit {prénom}', subtitle: 'Une vraie pause, ça compte aussi.' },
      { title: 'Bonne pause {prénom}', subtitle: 'On reprend après manger.' },
    ],
  },
  {
    from: 14,
    to: 17,
    variants: [
      { title: 'Bon après-midi {prénom}', subtitle: 'On s’y remet ?' },
      { title: 'Rebonjour {prénom}', subtitle: 'L’après-midi est à toi.' },
      { title: 'Bon après-midi {prénom}', subtitle: 'Un chapitre, puis un autre.' },
    ],
  },
  {
    from: 17,
    to: 19,
    variants: [
      { title: 'Bon goûter {prénom}', subtitle: 'Une petite pause, puis une séance.' },
      { title: 'Bon retour {prénom}', subtitle: 'La journée de cours est finie.' },
      { title: 'Bon goûter {prénom}', subtitle: 'Un goûter, puis on révise ?' },
    ],
  },
  {
    from: 19,
    to: 22,
    variants: [
      { title: 'Bonsoir {prénom}', subtitle: 'Belle journée ?' },
      { title: 'Bonsoir {prénom}', subtitle: 'Encore un peu, puis repos.' },
      { title: 'Bonne soirée {prénom}', subtitle: 'Une séance courte vaut mieux que rien.' },
    ],
  },
  {
    from: 22,
    to: 1,
    variants: [
      { title: 'Encore debout {prénom} ?', subtitle: 'Une dernière fiche, puis dodo.' },
      { title: 'Il se fait tard {prénom}', subtitle: 'Demain sera plus simple après une vraie nuit.' },
      { title: 'Encore debout {prénom} ?', subtitle: 'Pas trop tard, d’accord ?' },
    ],
  },
  {
    from: 1,
    to: 5,
    variants: [
      { title: 'Il est tard {prénom}', subtitle: 'La fiche attendra demain.' },
      { title: 'Il est tard {prénom}', subtitle: 'Le sommeil aussi, ça se révise.' },
      { title: 'Toujours là {prénom} ?', subtitle: 'Va dormir, tout sera encore là demain.' },
    ],
  },
];

/** The moment of the day of a local hour (0 to 23). */
export function slotFor(hour: number): GreetingSlot {
  return (
    GREETING_SLOTS.find((slot) => (slot.from < slot.to ? hour >= slot.from && hour < slot.to : hour >= slot.from || hour < slot.to)) ??
    GREETING_SLOTS[0]
  );
}

/** « DS de maths » stays as it is, « Composition de maths » becomes « composition de maths » inside a sentence. */
function inSentence(title: string): string {
  const firstWord = title.split(/\s/)[0] ?? '';
  return (firstWord.match(/\p{Lu}/gu)?.length ?? 0) >= 2 ? title : title.charAt(0).toLowerCase() + title.slice(1);
}

/**
 * Sub-sentence about the day when there is something useful to say (Paulin's document): a test today, tomorrow or
 * in less than 3 days, otherwise « Bon week-end. » on a Saturday or a Sunday during the day. Null otherwise.
 * `extra` is a line computed elsewhere (e.g. the session of the day), used before the week-end line.
 */
export function contextLine(deadlines: readonly Deadline[], today: string, hour: number, extra?: string | null): string | null {
  const next = deadlines
    .filter((d) => d.date >= today && daysBetween(today, d.date) <= 3)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? ''))[0];
  if (next) {
    const days = daysBetween(today, next.date);
    if (days === 0) return `Aujourd’hui, ${inSentence(next.title)}.`;
    if (days === 1) return `Demain, ${inSentence(next.title)}.`;
    return `${next.title.charAt(0).toUpperCase()}${next.title.slice(1)} dans ${days} jours.`;
  }
  if (extra) return extra;
  if (isWeekendDate(today) && hour >= 5 && hour < 22) return 'Bon week-end.';
  return null;
}

export type Greeting = { title: string; subtitle: string };

/**
 * The greeting of this opening: a variant of the moment of the day drawn at random (`random` from 0 to 1),
 * with the first name, and the useful sub-sentence instead of the usual one when there is one.
 */
export function pickGreeting(hour: number, firstName: string, random: number, context?: string | null): Greeting {
  const { variants } = slotFor(hour);
  const variant = variants[Math.min(variants.length - 1, Math.floor(Math.max(0, random) * variants.length))];
  return { title: variant.title.replace('{prénom}', firstName), subtitle: context ?? variant.subtitle };
}
