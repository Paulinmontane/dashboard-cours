import { describe, expect, it } from 'vitest';
import { makeChapter, makeSubject } from '../../test/fixtures';
import { buildCommands, groupCommands, normalizeText, searchCommands } from './commands';

const commands = buildCommands({
  pages: [
    { to: '/', label: 'Aujourd’hui' },
    { to: '/revisions', label: 'Révisions' },
    { to: '/moyennes', label: 'Moyennes' },
  ],
  subjects: [makeSubject({ id: 'maths', name: 'Mathématiques' }), makeSubject({ id: 'hist', name: 'Histoire' })],
  chapters: [
    makeChapter({ id: 'c1', subjectId: 'maths', number: 4, title: 'Dérivation et convexité' }),
    makeChapter({ id: 'c2', subjectId: 'hist', number: 1, title: 'Asie' }),
  ],
});

describe('normalizeText', () => {
  it('removes accents, case and extra spaces', () => {
    expect(normalizeText('  Mathématiques   ÉTÉ ')).toBe('mathematiques ete');
    expect(normalizeText('Aujourd’hui')).toBe('aujourd hui');
  });
});

describe('buildCommands', () => {
  it('lists pages, actions, subjects and chapters with their routes', () => {
    const byId = new Map(commands.map((c) => [c.id, c]));
    expect(byId.get('page:/revisions')?.to).toBe('/revisions');
    expect(byId.get('action:ds')?.to).toBe('/echeances');
    expect(byId.get('subject:maths')?.to).toBe('/matieres/maths');
    expect(byId.get('chapter:c1')).toMatchObject({ to: '/chapitres/c1', label: 'Ch4 – Dérivation et convexité', hint: 'Mathématiques' });
    expect(byId.get('action:theme-dark')?.theme).toBe('dark');
  });
});

describe('searchCommands', () => {
  it('ignores accents and case', () => {
    expect(searchCommands(commands, 'REVISIONS')[0].id).toBe('page:/revisions');
    expect(searchCommands(commands, 'derivation').map((c) => c.id)).toContain('chapter:c1');
  });
  it('needs every word, and also searches the subject of a chapter', () => {
    expect(searchCommands(commands, 'convexite mathem').map((c) => c.id)).toEqual(['chapter:c1']);
    expect(searchCommands(commands, 'convexite histoire')).toEqual([]);
  });
  it('puts a label that starts with the query first', () => {
    expect(searchCommands(commands, 'mo')[0].id).toBe('page:/moyennes');
  });
  it('finds actions by their keywords', () => {
    expect(searchCommands(commands, 'nuit').map((c) => c.id)).toEqual(['action:theme-dark']);
  });
  it('shows only pages and actions for an empty query', () => {
    const kinds = new Set(searchCommands(commands, '  ').map((c) => c.kind));
    expect([...kinds].sort()).toEqual(['action', 'page']);
  });
  it('respects the limit', () => {
    expect(searchCommands(commands, '', 2)).toHaveLength(2);
  });
});

describe('groupCommands', () => {
  it('groups in display order and drops empty groups', () => {
    const groups = groupCommands(searchCommands(commands, 'a'));
    expect(groups.map((g) => g.kind)).toEqual([...new Set(groups.map((g) => g.kind))]);
    expect(groupCommands([])).toEqual([]);
  });
});
