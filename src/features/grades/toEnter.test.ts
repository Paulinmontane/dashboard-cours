import { describe, expect, it } from 'vitest';
import { makeCopy, makeDeadline, makeGrade } from '../../test/fixtures';
import { deadlinesToEnter } from './toEnter';

const today = '2026-12-03';

describe('deadlinesToEnter', () => {
  it('lists the past tests that have no mark yet, latest first', () => {
    const deadlines = [
      makeDeadline({ id: 'a', date: '2026-11-10', title: 'DS A' }),
      makeDeadline({ id: 'b', date: '2026-11-25', title: 'DS B' }),
    ];
    expect(deadlinesToEnter({ deadlines, grades: [], copies: [] }, today).map((d) => d.id)).toEqual(['b', 'a']);
  });

  it('leaves out future tests, tests with a mark, tests with a graded copy, other kinds and very old ones', () => {
    const deadlines = [
      makeDeadline({ id: 'future', date: '2026-12-10' }),
      makeDeadline({ id: 'entered', date: '2026-11-20' }),
      makeDeadline({ id: 'copied', date: '2026-11-21' }),
      makeDeadline({ id: 'other', date: '2026-11-22', type: 'autre' }),
      makeDeadline({ id: 'old', date: '2026-09-01' }),
      makeDeadline({ id: 'today', date: today }),
    ];
    const grades = [makeGrade({ id: 'n', deadlineId: 'entered' })];
    const copies = [makeCopy({ id: 'c', deadlineId: 'copied', grade: { value: 12, outOf: 20 } })];
    expect(deadlinesToEnter({ deadlines, grades, copies }, today).map((d) => d.id)).toEqual(['today']);
  });

  it('keeps a test whose copy has no mark yet, and shows only the first few', () => {
    const deadlines = ['a', 'b', 'c', 'd'].map((id, i) => makeDeadline({ id, date: `2026-11-2${i}` }));
    const copies = [makeCopy({ deadlineId: 'a' })];
    expect(deadlinesToEnter({ deadlines, grades: [], copies }, today)).toHaveLength(3);
    expect(deadlinesToEnter({ deadlines: [deadlines[0]!], grades: [], copies }, today)).toHaveLength(1);
  });
});
