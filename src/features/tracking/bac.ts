// The bac (P2-M27): coefficients of the bac général (session 2027 and after), averages of the school year by
// period, and a projected bac mark with its mention. Pure functions, no React, no clock: `today` is always given.
//
// Rules (sources in docs/prompts-et-consignes/29-bac.md):
// - 100 common coefficients: 40 of « contrôle continu » (annual averages of première and terminale), 60 of exams
//   (French written 5 and oral 5, mathematics 2 taken in première from session 2027, philosophy 8, two specialties
//   16 each, grand oral 8, down from 10 since session 2027).
// - Each optional course adds 2 per year followed (maths expertes in terminale only: 2).
// - A « contrôle continu » mark is the annual average, rounded up to the tenth (Code de l'éducation, D334-8).
// - At least 10: passed; 8 to under 10: second group (no mention then); under 8: failed.
// - Mentions at 12, 14, 16, and « félicitations du jury » at 18.
import type { BacSettings, Subject } from '../../lib/schemas';
import { countedGrades, weightedAverage, type GradeItem } from './tracking';

// ---------------------------------------------------------------------------------------------------------
// Lines of the bac

export type BacGroup = 'cc1' | 'cc2' | 'anticipated' | 'final' | 'option';

export type BacLine = {
  /** Stable key, used in `BacSettings.results` and `targets`. */
  id: string;
  label: string;
  coef: number;
  group: BacGroup;
  year: '1re' | 'tle';
  /** Key of the subject of the dashboard behind this line (several lines can share one: `hg-1re`, `hg-tle`). */
  link?: string;
};

export const BAC_GROUP_LABELS: Record<BacGroup, string> = {
  cc1: 'Contrôle continu de première',
  cc2: 'Contrôle continu de terminale',
  anticipated: 'Épreuves passées en première',
  final: 'Épreuves de terminale',
  option: 'Options',
};

/** Subjects of the bac that can be linked to a subject of the dashboard, with the names they are guessed from. */
export const BAC_LINKS: { key: string; label: string; guess?: RegExp }[] = [
  { key: 'hg', label: 'Histoire-géographie', guess: /histoire|geo|^hg$/ },
  { key: 'lva', label: 'Langue vivante A', guess: /anglais|^lva/ },
  { key: 'lvb', label: 'Langue vivante B', guess: /italien|espagnol|allemand|^lvb/ },
  { key: 'es', label: 'Enseignement scientifique', guess: /enseignement scientifique|ens\.? sci|^es$/ },
  { key: 'eps', label: 'EPS', guess: /eps|sport/ },
  { key: 'emc', label: 'EMC', guess: /emc|moral|civique/ },
  { key: 'philo', label: 'Philosophie', guess: /philo/ },
  { key: 'spe1', label: 'Spécialité 1', guess: /physique|chimie/ },
  { key: 'spe2', label: 'Spécialité 2', guess: /^math(?!.*(expert|compl))/ },
];

/** Every line of the bac of the student, in the order of the bulletin of results. */
export function bacLines(bac: BacSettings | undefined): BacLine[] {
  const dropped = bac?.droppedSpecialty;
  const lines: BacLine[] = [
    { id: 'hg-1re', label: 'Histoire-géographie', coef: 3, group: 'cc1', year: '1re', link: 'hg' },
    { id: 'lva-1re', label: 'Langue vivante A', coef: 3, group: 'cc1', year: '1re', link: 'lva' },
    { id: 'lvb-1re', label: 'Langue vivante B', coef: 3, group: 'cc1', year: '1re', link: 'lvb' },
    { id: 'es-1re', label: 'Enseignement scientifique', coef: 3, group: 'cc1', year: '1re', link: 'es' },
    { id: 'emc-1re', label: 'EMC', coef: 1, group: 'cc1', year: '1re', link: 'emc' },
    { id: 'spe3-1re', label: dropped ? `Spécialité arrêtée (${dropped})` : 'Spécialité arrêtée en fin de première', coef: 8, group: 'cc1', year: '1re' },
    { id: 'hg-tle', label: 'Histoire-géographie', coef: 3, group: 'cc2', year: 'tle', link: 'hg' },
    { id: 'lva-tle', label: 'Langue vivante A', coef: 3, group: 'cc2', year: 'tle', link: 'lva' },
    { id: 'lvb-tle', label: 'Langue vivante B', coef: 3, group: 'cc2', year: 'tle', link: 'lvb' },
    { id: 'es-tle', label: 'Enseignement scientifique', coef: 3, group: 'cc2', year: 'tle', link: 'es' },
    { id: 'eps-tle', label: 'EPS', coef: 6, group: 'cc2', year: 'tle', link: 'eps' },
    { id: 'emc-tle', label: 'EMC', coef: 1, group: 'cc2', year: 'tle', link: 'emc' },
    { id: 'fr-ecrit', label: 'Français écrit', coef: 5, group: 'anticipated', year: '1re' },
    { id: 'fr-oral', label: 'Français oral', coef: 5, group: 'anticipated', year: '1re' },
    { id: 'maths-anticipee', label: 'Mathématiques (épreuve anticipée)', coef: 2, group: 'anticipated', year: '1re' },
    { id: 'philo', label: 'Philosophie', coef: 8, group: 'final', year: 'tle', link: 'philo' },
    { id: 'spe1', label: 'Spécialité 1', coef: 16, group: 'final', year: 'tle', link: 'spe1' },
    { id: 'spe2', label: 'Spécialité 2', coef: 16, group: 'final', year: 'tle', link: 'spe2' },
    { id: 'grand-oral', label: 'Grand oral', coef: 8, group: 'final', year: 'tle' },
  ];
  for (const option of bac?.options ?? []) {
    const link = `opt-${option.id}`;
    if (option.firstYear) lines.push({ id: `${link}-1re`, label: `${option.name} (première)`, coef: 2, group: 'option', year: '1re', link });
    if (option.finalYear) lines.push({ id: `${link}-tle`, label: `${option.name} (terminale)`, coef: 2, group: 'option', year: 'tle', link });
  }
  return lines;
}

/** Lower case, without accents, for guessing a subject from its name. */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Every link key of the student (the fixed ones and one per option) with its label. */
export function linkKeys(bac: BacSettings | undefined): { key: string; label: string; guess?: RegExp }[] {
  return [...BAC_LINKS, ...(bac?.options ?? []).map((o) => ({ key: `opt-${o.id}`, label: o.name }))];
}

/**
 * Subject of the dashboard behind each bac subject: the one chosen in the settings, else the one guessed from its
 * name (« Physique-Chimie » → spécialité 1). A subject that no longer exists is ignored.
 */
export function effectiveLinks(subjects: readonly Pick<Subject, 'id' | 'name'>[], bac: BacSettings | undefined): Record<string, string> {
  const exists = new Set(subjects.map((s) => s.id));
  const links: Record<string, string> = {};
  for (const { key, label, guess } of linkKeys(bac)) {
    const chosen = bac?.links?.[key];
    if (chosen !== undefined) {
      if (exists.has(chosen)) links[key] = chosen;
      continue;
    }
    const optionName = key.startsWith('opt-') ? normalize(label) : null;
    const found = subjects.find((s) => {
      const name = normalize(s.name);
      return optionName ? name === optionName || name.includes(optionName) : guess?.test(name) === true;
    });
    if (found) links[key] = found.id;
  }
  return links;
}

// ---------------------------------------------------------------------------------------------------------
// Periods of the school year

export type SchoolPeriod = { label: string; start: string; end: string };

/** First day of the school year of `today` (1st August: the summer belongs to the next year). */
export function schoolYearStart(today: string): string {
  const year = Number(today.slice(0, 4));
  return today >= `${year}-08-01` ? `${year}-08-01` : `${year - 1}-08-01`;
}

/** Trimesters (2 dates), semesters (1 date) or the whole year (none) of the school year of `today`. */
export function schoolPeriods(periodEnds: readonly string[] | undefined, today: string): SchoolPeriod[] {
  const start = schoolYearStart(today);
  const end = `${Number(start.slice(0, 4)) + 1}-07-31`;
  const ends = [...new Set(periodEnds ?? [])].filter((d) => d >= start && d < end).sort();
  const names = ends.length === 2 ? ['1er trimestre', '2e trimestre', '3e trimestre'] : ends.length === 1 ? ['1er semestre', '2e semestre'] : ['Année'];
  const periods: SchoolPeriod[] = [];
  let from = start;
  [...ends, end].forEach((to, index) => {
    periods.push({ label: names[index]!, start: from, end: to });
    from = nextDay(to);
  });
  return periods;
}

function nextDay(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** The period `date` falls in, or -1. */
export function periodIndex(periods: readonly SchoolPeriod[], date: string): number {
  return periods.findIndex((p) => p.start <= date && date <= p.end);
}

export type SubjectYear = {
  /** Average of each period (null without a grade in it). */
  periods: (number | null)[];
  /** Mean of the period averages, like the « livret scolaire » (a period without a grade is left out). */
  annual: number | null;
  count: number;
};

/** Averages of one subject over the periods of the school year (duplicates left out). */
export function subjectYear(items: readonly GradeItem[], subjectId: string, periods: readonly SchoolPeriod[]): SubjectYear {
  const own = countedGrades(items).filter((item) => item.subjectId === subjectId);
  const byPeriod = periods.map((p) => weightedAverage(own.filter((item) => p.start <= item.date && item.date <= p.end)));
  const present = byPeriod.filter((a): a is number => a !== null);
  const count = own.filter((item) => periods.some((p) => p.start <= item.date && item.date <= p.end)).length;
  return { periods: byPeriod, annual: present.length ? present.reduce((a, b) => a + b, 0) / present.length : null, count };
}

/** Rounded up to the tenth (14,23 → 14,3), as a « contrôle continu » mark (D334-8). */
export function roundUpTenth(value: number): number {
  return Math.min(20, Math.ceil(value * 10 - 1e-9) / 10);
}

// ---------------------------------------------------------------------------------------------------------
// Projection

/**
 * Where the mark of a line comes from: typed (known), supposed (a target typed by the student), the current
 * average of terminale, or « like in terminale » for a mark of première not typed yet. Null: nothing to go on.
 */
export type BacSource = 'known' | 'target' | 'current' | 'assumed';

export const BAC_SOURCE_LABELS: Record<BacSource, string> = {
  known: 'note connue',
  target: 'note supposée',
  current: 'moyenne actuelle',
  assumed: 'comme en terminale',
};

export type ResolvedLine = BacLine & {
  value: number | null;
  source: BacSource | null;
  /** Points of bac average one more point on this line brings (coef / total). */
  weight: number;
  subjectId?: string;
};

export type Mention = { label: string; tone: 'danger' | 'warning' | 'neutral' | 'success' };

export const MENTION_STEPS = [
  { at: 10, label: 'Admis' },
  { at: 12, label: 'Mention assez bien' },
  { at: 14, label: 'Mention bien' },
  { at: 16, label: 'Mention très bien' },
  { at: 18, label: 'Félicitations du jury' },
] as const;

/** Result of a bac average: failed, second group, passed, then the mentions. */
export function mentionOf(average: number): Mention {
  if (average < 8) return { label: 'Ajourné', tone: 'danger' };
  if (average < 10) return { label: 'Rattrapage (second groupe)', tone: 'warning' };
  const step = [...MENTION_STEPS].reverse().find((s) => average >= s.at)!;
  return { label: step.label, tone: step.at >= 12 ? 'success' : 'neutral' };
}

export type BacProjection = {
  lines: ResolvedLine[];
  /** Sum of the coefficients of the student (100 + options). */
  total: number;
  /** Coefficients of the lines that have a mark. */
  covered: number;
  /** Projected average on 20 over the lines that have a mark; null when none has one. */
  average: number | null;
  /** Average of the known marks only (typed by hand). */
  knownAverage: number | null;
  mention: Mention | null;
  /** Next threshold (passed, then each mention) and how many points of average are missing to reach it. */
  next: { label: string; at: number; missing: number } | null;
};

export type BacInput = {
  bac: BacSettings | undefined;
  subjects: readonly Pick<Subject, 'id' | 'name'>[];
  items: readonly GradeItem[];
  today: string;
};

/** Every line with its mark and where it comes from, the projected average and the mention. */
export function projectBac({ bac, subjects, items, today }: BacInput): BacProjection {
  const lines = bacLines(bac);
  const total = lines.reduce((sum, l) => sum + l.coef, 0);
  const links = effectiveLinks(subjects, bac);
  const periods = schoolPeriods(bac?.periodEnds, today);
  const annualOf = (subjectId: string | undefined) => (subjectId ? subjectYear(items, subjectId, periods).annual : null);

  const resolved = lines.map((line): ResolvedLine => {
    const subjectId = line.link ? links[line.link] : undefined;
    const known = bac?.results?.[line.id];
    const target = bac?.targets?.[line.id];
    const annual = annualOf(subjectId);
    let value: number | null = null;
    let source: BacSource | null = null;
    if (known !== undefined) [value, source] = [known, 'known'];
    else if (line.group === 'final') {
      // An exam still to come: the target first, else the current average of the subject.
      if (target !== undefined) [value, source] = [target, 'target'];
      else if (annual !== null) [value, source] = [annual, 'current'];
    } else if (line.year === 'tle') {
      // Contrôle continu of terminale: the annual average so far, rounded up to the tenth.
      if (annual !== null) [value, source] = [roundUpTenth(annual), 'current'];
      else if (target !== undefined) [value, source] = [target, 'target'];
    } else if (target !== undefined) [value, source] = [target, 'target'];
    else if (line.group !== 'anticipated' && annual !== null) [value, source] = [roundUpTenth(annual), 'assumed'];
    return { ...line, value, source, weight: line.coef / total, ...(subjectId ? { subjectId } : {}) };
  });

  const withValue = resolved.filter((l) => l.value !== null);
  const covered = withValue.reduce((sum, l) => sum + l.coef, 0);
  const average = covered > 0 ? withValue.reduce((sum, l) => sum + l.value! * l.coef, 0) / covered : null;
  const known = resolved.filter((l) => l.source === 'known');
  const knownCoef = known.reduce((sum, l) => sum + l.coef, 0);
  const knownAverage = knownCoef > 0 ? known.reduce((sum, l) => sum + l.value! * l.coef, 0) / knownCoef : null;
  const step = average === null ? undefined : MENTION_STEPS.find((s) => s.at > average);
  return {
    lines: resolved,
    total,
    covered,
    average,
    knownAverage,
    mention: average === null ? null : mentionOf(average),
    next: step && average !== null ? { label: step.label, at: step.at, missing: step.at - average } : null,
  };
}

/**
 * Points needed on one line to raise the projected average by `missing` (the other marks unchanged), or null
 * when that line cannot get there (more than 20, or no mark to raise).
 */
export function pointsNeeded(projection: BacProjection, line: ResolvedLine, missing: number): number | null {
  if (line.value === null || projection.covered === 0) return null;
  const needed = (missing * projection.covered) / line.coef;
  return line.value + needed <= 20 ? needed : null;
}

/** The line still open (not known) where the fewest points reach the next threshold: the heaviest one. */
export function bestLever(projection: BacProjection): { line: ResolvedLine; points: number } | null {
  if (!projection.next) return null;
  const open = projection.lines.filter((l) => l.source !== null && l.source !== 'known').sort((a, b) => b.coef - a.coef);
  for (const line of open) {
    const points = pointsNeeded(projection, line, projection.next.missing);
    if (points !== null) return { line, points };
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------
// Settings

/** Settings of the bac with one mark typed, changed or removed (null). Empty records are dropped. */
export function withMark(bac: BacSettings | undefined, field: 'results' | 'targets', lineId: string, value: number | null): BacSettings {
  const record = { ...(bac?.[field] ?? {}) };
  if (value === null) delete record[lineId];
  else record[lineId] = value;
  const next: BacSettings = { ...(bac ?? {}) };
  if (Object.keys(record).length) next[field] = record;
  else delete next[field];
  return next;
}
