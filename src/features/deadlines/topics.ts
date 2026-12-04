import { TOPIC_MAX_LENGTH, type Deadline } from '../../lib/schemas';

/** A theme of a DS as the screens show it. */
export type TopicRow = { label: string; done: boolean };

export type TopicProgress = { done: number; total: number; ratio: number };

/** Same theme whatever the case, the accents or the spaces (« suites » = « Suites  »). */
function topicKey(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * What the student typed, cut into themes: one per line (a pasted list works), or separated by « ; ».
 * Leading bullets and numbers (« - », « • », « 1. », « 2) ») are dropped, doubles too.
 */
export function parseTopicInput(text: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of text.split(/[\n;]+/)) {
    const label = part
      .replace(/^\s*(?:[-–—•*·]+|\d+\s*[.)-])\s*/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, TOPIC_MAX_LENGTH)
      .trim();
    const key = topicKey(label);
    if (!label || seen.has(key)) continue;
    seen.add(key);
    result.push(label);
  }
  return result;
}

/** The themes of a DS in their order, each with its check. Checks of a removed theme are ignored. */
export function topicRows(deadline: Deadline): TopicRow[] {
  const done = new Set(deadline.topicsDone ?? []);
  return (deadline.topics ?? []).map((label) => ({ label, done: done.has(label) }));
}

export function topicProgress(deadline: Deadline): TopicProgress {
  const rows = topicRows(deadline);
  const done = rows.filter((r) => r.done).length;
  return { done, total: rows.length, ratio: rows.length === 0 ? 0 : done / rows.length };
}

/** The DS with its two lists, fields dropped when empty (the data stays as small as before). */
function withTopics(deadline: Deadline, topics: string[], topicsDone: string[]): Deadline {
  const next: Deadline = { ...deadline };
  delete next.topics;
  delete next.topicsDone;
  const kept = new Set(topics);
  const done = topicsDone.filter((t) => kept.has(t));
  if (topics.length > 0) next.topics = topics;
  if (done.length > 0) next.topicsDone = done;
  return next;
}

/** Adds the themes typed (see {@link parseTopicInput}) at the end; a theme already there is not added twice. */
export function addTopics(deadline: Deadline, text: string): Deadline {
  const current = deadline.topics ?? [];
  const known = new Set(current.map(topicKey));
  const added = parseTopicInput(text).filter((label) => !known.has(topicKey(label)));
  if (added.length === 0) return deadline;
  return withTopics(deadline, [...current, ...added], deadline.topicsDone ?? []);
}

export function removeTopic(deadline: Deadline, label: string): Deadline {
  return withTopics(
    deadline,
    (deadline.topics ?? []).filter((t) => t !== label),
    (deadline.topicsDone ?? []).filter((t) => t !== label),
  );
}

export function setTopicDone(deadline: Deadline, label: string, done: boolean): Deadline {
  if (!(deadline.topics ?? []).includes(label)) return deadline;
  const others = (deadline.topicsDone ?? []).filter((t) => t !== label);
  return withTopics(deadline, deadline.topics ?? [], done ? [...others, label] : others);
}

/** « 2/5 thèmes révisés », « 1 thème à réviser », or nothing without theme. */
export function topicSummary(deadline: Deadline): string | null {
  const { done, total } = topicProgress(deadline);
  if (total === 0) return null;
  if (done === 0) return `${total} thème${total > 1 ? 's' : ''} à réviser`;
  return `${done}/${total} thème${total > 1 ? 's' : ''} révisé${total > 1 ? 's' : ''}`;
}

/** The instructions of the teacher for a DS; an empty text removes them. */
export function setDeadlineNotes(deadline: Deadline, text: string): Deadline {
  const next: Deadline = { ...deadline };
  const notes = text.replace(/\s+$/g, '').replace(/^\s*\n/, '');
  if (notes.trim()) next.notes = notes;
  else delete next.notes;
  return next;
}
