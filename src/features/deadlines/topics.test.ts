import { describe, expect, it } from 'vitest';
import { deadlineSchema, type Deadline } from '../../lib/schemas';
import { addTopics, parseTopicInput, removeTopic, setTopicDone, topicProgress, topicRows, topicSummary } from './topics';

const ds: Deadline = {
  id: 'ds-1',
  subjectId: 'maths',
  title: 'DS de maths',
  type: 'DS',
  date: '2026-12-14',
  weight: 2,
  ficheIds: [],
};

describe('parseTopicInput', () => {
  it('cuts a pasted list into themes, without bullets, numbers or doubles', () => {
    expect(parseTopicInput('- Suites\n• Limites ; 2) Dérivation\n3. suites\n\n   ')).toEqual(['Suites', 'Limites', 'Dérivation']);
  });

  it('keeps commas inside a theme and shortens a very long one', () => {
    expect(parseTopicInput('Loi binomiale, espérance')).toEqual(['Loi binomiale, espérance']);
    expect(parseTopicInput('a'.repeat(300))[0]).toHaveLength(120);
  });
});

describe('themes of a DS', () => {
  it('adds at the end, never twice (case and accents ignored)', () => {
    const one = addTopics(ds, 'Suites');
    const two = addTopics(one, 'Limites\nsuites');
    expect(two.topics).toEqual(['Suites', 'Limites']);
    expect(addTopics(two, 'LIMITÉS')).toBe(two);
    expect(addTopics(two, '  ')).toBe(two);
  });

  it('checks, unchecks and removes, and stays valid for the schema', () => {
    let d = addTopics(ds, 'Suites\nLimites\nDérivation');
    d = setTopicDone(d, 'Limites', true);
    d = setTopicDone(d, 'Inconnu', true);
    expect(topicRows(d)).toEqual([
      { label: 'Suites', done: false },
      { label: 'Limites', done: true },
      { label: 'Dérivation', done: false },
    ]);
    expect(topicProgress(d)).toEqual({ done: 1, total: 3, ratio: 1 / 3 });
    expect(topicSummary(d)).toBe('1/3 thèmes révisés');
    expect(deadlineSchema.safeParse(d).success).toBe(true);

    d = removeTopic(d, 'Limites');
    expect(d.topicsDone).toBeUndefined();
    expect(topicSummary(d)).toBe('2 thèmes à réviser');
    d = setTopicDone(setTopicDone(d, 'Suites', true), 'Suites', false);
    expect(d.topicsDone).toBeUndefined();
  });

  it('leaves a DS without theme exactly as before', () => {
    const d = removeTopic(addTopics(ds, 'Suites'), 'Suites');
    expect(d).toEqual(ds);
    expect(topicSummary(ds)).toBeNull();
    expect(topicProgress(ds)).toEqual({ done: 0, total: 0, ratio: 0 });
  });
});

describe('sync of the themes', () => {
  it('keeps the themes added and checked on two devices', async () => {
    const { mergeData } = await import('../account/merge');
    const { createEmptyData } = await import('../../store/data');
    const { makeSubject } = await import('../../test/fixtures');
    const base = { ...createEmptyData(), subjects: [makeSubject({ id: 'maths' })], deadlines: [addTopics(ds, 'Suites\nLimites')] };
    const phone = { ...base, deadlines: [setTopicDone(base.deadlines[0], 'Suites', true)] };
    const computer = { ...base, deadlines: [setTopicDone(addTopics(base.deadlines[0], 'Dérivation'), 'Limites', true)] };
    const result = mergeData(base, phone, computer);
    expect(result.conflicts).toEqual([]);
    const merged = result.merged.deadlines[0];
    expect(merged.topics).toEqual(['Suites', 'Limites', 'Dérivation']);
    expect([...(merged.topicsDone ?? [])].sort()).toEqual(['Limites', 'Suites']);
  });
});

describe('instructions of a DS', () => {
  it('keeps the text, removes it when empty', async () => {
    const { setDeadlineNotes } = await import('./topics');
    const d = setDeadlineNotes(ds, 'Intro, 3 parties, conclusion\n\n');
    expect(d.notes).toBe('Intro, 3 parties, conclusion');
    expect(setDeadlineNotes(d, '   ')).toEqual(ds);
  });
});
