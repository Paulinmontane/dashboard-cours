import { describe, expect, it } from 'vitest';
import { averageCurve, plotPoints, targetGrade, targetVerdict } from './simulator';

describe('targetGrade', () => {
  it('finds the mark to get: 14 (coef 2) and 12 (coef 3), objective 14, next test coef 3 → 16', () => {
    const items = [
      { grade: 14, coef: 2 },
      { grade: 12, coef: 3 },
    ];
    expect(targetGrade(items, 14, 3)).toBeCloseTo(16, 10);
  });

  it('gives back the objective itself when the subject has no mark yet', () => {
    expect(targetGrade([], 14, 1)).toBe(14);
    expect(targetGrade([], 14, 3)).toBe(14);
  });

  it('can ask for more than 20: impossible with the next test alone', () => {
    // 8 (coef 3), objective 16, next test coef 1: (16 × 4 − 24) / 1 = 40.
    const needed = targetGrade([{ grade: 8, coef: 3 }], 16, 1)!;
    expect(needed).toBeCloseTo(40, 10);
    expect(targetVerdict(needed)).toEqual({ kind: 'impossible', needed });
    // Exactly 20 is still possible.
    expect(targetVerdict(20)).toEqual({ kind: 'needed', needed: 20 });
  });

  it('is already assured when the mark to get is 0 or less', () => {
    // 18 (coef 4), objective 10, next test coef 1: (10 × 5 − 72) / 1 = −22.
    const needed = targetGrade([{ grade: 18, coef: 4 }], 10, 1)!;
    expect(needed).toBeLessThan(0);
    expect(targetVerdict(needed)).toEqual({ kind: 'assured' });
    expect(targetVerdict(0)).toEqual({ kind: 'assured' });
  });

  it('gives nothing for a test without a positive coefficient', () => {
    expect(targetGrade([{ grade: 10, coef: 1 }], 14, 0)).toBeNull();
    expect(targetGrade([{ grade: 10, coef: 1 }], 14, -1)).toBeNull();
    expect(targetGrade([{ grade: 10, coef: 1 }], Number.NaN, 1)).toBeNull();
  });
});

describe('averageCurve', () => {
  it('is empty without a mark', () => {
    expect(averageCurve([])).toEqual([]);
  });

  it('gives the running weighted average after each mark, oldest first', () => {
    const curve = averageCurve([
      { date: '2026-11-20', grade: 12, coef: 3, title: 'DS 2' },
      { date: '2026-10-05', grade: 14, coef: 2, title: 'DS 1' },
      { date: '2026-12-01', grade: 18, coef: 1 },
    ]);
    expect(curve.map((p) => p.date)).toEqual(['2026-10-05', '2026-11-20', '2026-12-01']);
    expect(curve[0]!.average).toBeCloseTo(14, 10);
    // (14 × 2 + 12 × 3) / 5 = 12.8
    expect(curve[1]!.average).toBeCloseTo(12.8, 10);
    // (64 + 18) / 6
    expect(curve[2]!.average).toBeCloseTo(82 / 6, 10);
    expect(curve[0]!.title).toBe('DS 1');
    expect(curve[2]!.title).toBeUndefined();
  });
});

describe('plotPoints', () => {
  const box = { width: 320, height: 160, left: 30, right: 10, top: 10, bottom: 20 };

  it('puts 0 at the bottom and 20 at the top of the axis, spread over the width', () => {
    const [a, b, c] = plotPoints([0, 10, 20], box);
    expect(a).toEqual({ x: 30, y: 140 });
    expect(b).toEqual({ x: 170, y: 75 });
    expect(c).toEqual({ x: 310, y: 10 });
  });

  it('centers a single point and keeps out-of-range values on the axis', () => {
    expect(plotPoints([25], box)).toEqual([{ x: 170, y: 10 }]);
    expect(plotPoints([-3], box)[0]!.y).toBe(140);
    expect(plotPoints([], box)).toEqual([]);
  });
});
