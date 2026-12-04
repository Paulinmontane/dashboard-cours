// Command palette (Ctrl+K): the list of things one can reach and the search in it. Pure, no React.
import type { Chapter, Subject } from '../../lib/schemas';
import type { ThemePreference } from '../../lib/themeConfig';
import { chapterLabel, sortChapters } from '../chapters/chapters';

export type CommandKind = 'page' | 'action' | 'subject' | 'chapter';

export type Command = {
  id: string;
  kind: CommandKind;
  label: string;
  /** Small grey text after the label (the subject of a chapter, for example). */
  hint?: string;
  /** Extra words that also find the command. */
  keywords?: string;
  /** Where to go (a route)... */
  to?: string;
  /** ...or the theme to apply. */
  theme?: ThemePreference;
};

export const KIND_LABELS: Record<CommandKind, string> = {
  page: 'Pages',
  action: 'Actions',
  subject: 'Matières',
  chapter: 'Chapitres',
};

/** Order of the groups in the list. */
export const KIND_ORDER: readonly CommandKind[] = ['page', 'action', 'subject', 'chapter'];

/** Without accents, in lower case, single spaces: « Révisions » and « revisions » become the same text. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

type PageInput = { to: string; label: string };

/** Fixed actions (the routes are those of the pages they lead to). */
export const ACTIONS: readonly Command[] = [
  { id: 'action:revision', kind: 'action', label: 'Noter une révision', to: '/revisions', keywords: 'reviser fiche chapitre' },
  { id: 'action:ds', kind: 'action', label: 'Ajouter un DS', to: '/echeances', keywords: 'echeance devoir surveille composition' },
  { id: 'action:note', kind: 'action', label: 'Ajouter une note', to: '/moyennes', keywords: 'moyenne controle' },
  { id: 'action:theme-light', kind: 'action', label: 'Thème clair', theme: 'light', keywords: 'apparence' },
  { id: 'action:theme-dark', kind: 'action', label: 'Thème sombre', theme: 'dark', keywords: 'apparence nuit' },
  { id: 'action:theme-auto', kind: 'action', label: 'Thème automatique', theme: 'auto', keywords: 'apparence appareil' },
];

/** Every command: pages, actions, subjects (alphabetical) and chapters (year's order, by subject). */
export function buildCommands(data: { pages: readonly PageInput[]; subjects: readonly Subject[]; chapters: readonly Chapter[] }): Command[] {
  const subjects = [...data.subjects].sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
  const subjectName = new Map(subjects.map((s) => [s.id, s.name]));
  const chapters = subjects.flatMap((s) => sortChapters(data.chapters.filter((c) => c.subjectId === s.id)));
  return [
    ...data.pages.map((p): Command => ({ id: `page:${p.to}`, kind: 'page', label: p.label, to: p.to })),
    ...ACTIONS,
    ...subjects.map((s): Command => ({ id: `subject:${s.id}`, kind: 'subject', label: s.name, to: `/matieres/${s.id}` })),
    ...chapters.map(
      (c): Command => ({ id: `chapter:${c.id}`, kind: 'chapter', label: chapterLabel(c), hint: subjectName.get(c.subjectId), to: `/chapitres/${c.id}` }),
    ),
  ];
}

/** Lower is better; null when the command does not match every word of the query. */
function score(command: Command, words: string[]): number | null {
  const label = normalizeText(command.label);
  const rest = normalizeText(`${command.hint ?? ''} ${command.keywords ?? ''}`);
  let total = 0;
  for (const word of words) {
    if (label.startsWith(word)) total += 0;
    else if (label.split(' ').some((w) => w.startsWith(word))) total += 1;
    else if (label.includes(word)) total += 2;
    else if (rest.includes(word)) total += 3;
    else return null;
  }
  return total;
}

/**
 * The commands that match the query (every word must be found, accents and case ignored), best first, then in
 * the original order. An empty query gives the pages and actions only (the long lists wait for a search).
 */
export function searchCommands(commands: readonly Command[], query: string, limit = 30): Command[] {
  const words = normalizeText(query).split(' ').filter(Boolean);
  if (words.length === 0) return commands.filter((c) => c.kind === 'page' || c.kind === 'action').slice(0, limit);
  return commands
    .map((command, index) => ({ command, index, rank: score(command, words) }))
    .filter((entry): entry is { command: Command; index: number; rank: number } => entry.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.command);
}

/** Results grouped by kind, in the group order. */
export function groupCommands(results: readonly Command[]): { kind: CommandKind; items: Command[] }[] {
  return KIND_ORDER.map((kind) => ({ kind, items: results.filter((c) => c.kind === kind) })).filter((g) => g.items.length > 0);
}
