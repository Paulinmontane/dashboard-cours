import { describe, expect, it } from 'vitest';
import { makeDeadline } from '../../test/fixtures';
import { bacCountdownLine, grandOralDeadline } from './bacDates';

describe('bacCountdownLine', () => {
  it('shows the Bac in days and the start of the Grand oral window', () => {
    // 2026-12-03 to 2027-06-14 is 193 days.
    expect(bacCountdownLine([], '2026-12-03')).toBe('Bac dans 193 jours · Grand oral à partir du 21 juin');
  });

  it('uses a singular for one day', () => {
    expect(bacCountdownLine([], '2027-06-13')).toBe('Bac dans 1 jour · Grand oral à partir du 21 juin');
  });

  it('replaces the window by a Grand oral deadline, whatever its case and accents', () => {
    const oral = makeDeadline({ id: 'go', title: 'GRAND ORAL', type: 'oral', date: '2027-06-25' });
    expect(bacCountdownLine([oral], '2027-06-10')).toBe('Bac dans 4 jours · Grand oral dans 15 jours');
    expect(grandOralDeadline([makeDeadline({ title: 'Grand Oral', date: '2026-12-10' })], '2026-12-01')?.title).toBe('Grand Oral');
  });

  it('never takes a « Grand oral blanc » for the real one', () => {
    const blank = makeDeadline({ title: 'Grand oral blanc (jours à définir)', type: 'oral', date: '2027-03-29' });
    expect(grandOralDeadline([blank], '2026-12-03')).toBeUndefined();
    expect(bacCountdownLine([blank], '2026-12-03')).toBe('Bac dans 193 jours · Grand oral à partir du 21 juin');
  });

  it('ignores a Grand oral deadline that is past, and other titles', () => {
    const past = makeDeadline({ title: 'Grand oral blanc', date: '2026-11-01' });
    const other = makeDeadline({ id: 'x', title: 'DS maths', date: '2026-12-10' });
    expect(bacCountdownLine([past, other], '2026-12-03')).toContain('à partir du 21 juin');
  });

  it('drops the Bac once it started, and keeps the Grand oral window', () => {
    expect(bacCountdownLine([], '2027-06-14')).toBe('Bac aujourd’hui · Grand oral à partir du 21 juin');
    expect(bacCountdownLine([], '2027-06-15')).toBe('Grand oral à partir du 21 juin');
    expect(bacCountdownLine([], '2027-06-21')).toBe('Grand oral jusqu’au 2 juillet');
  });

  it('shows nothing once everything is past', () => {
    expect(bacCountdownLine([], '2027-07-03')).toBeNull();
  });
});
