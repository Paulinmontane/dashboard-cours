import { describe, expect, it } from 'vitest';
import { makeDeadline } from '../../test/fixtures';
import { contextLine, GREETING_SLOTS, pickGreeting, slotFor } from './greetings';

describe('greetings of the welcome screen', () => {
  it('has at least three variants for each of the seven moments of the day, all with the first name', () => {
    expect(GREETING_SLOTS).toHaveLength(7);
    for (const slot of GREETING_SLOTS) {
      expect(slot.variants.length).toBeGreaterThanOrEqual(3);
      for (const variant of slot.variants) {
        expect(variant.title).toContain('{prénom}');
        expect(variant.subtitle.length).toBeGreaterThan(0);
      }
    }
  });

  it('covers every hour of the day, with the moments of Paulin’s document', () => {
    for (let hour = 0; hour < 24; hour++) expect(GREETING_SLOTS).toContain(slotFor(hour));
    expect(slotFor(5).variants[0].title).toBe('Bonjour {prénom}');
    expect(slotFor(10).variants[0].title).toBe('Bonjour {prénom}');
    expect(slotFor(11).variants[0].title).toBe('Bon appétit {prénom}');
    expect(slotFor(14).variants[0].title).toBe('Bon après-midi {prénom}');
    expect(slotFor(17).variants[0].title).toBe('Bon goûter {prénom}');
    expect(slotFor(19).variants[0].title).toBe('Bonsoir {prénom}');
    expect(slotFor(22).variants[0].title).toBe('Encore debout {prénom} ?');
    expect(slotFor(0).variants[0].title).toBe('Encore debout {prénom} ?');
    expect(slotFor(1).variants[0].title).toBe('Il est tard {prénom}');
    expect(slotFor(4).variants[0].title).toBe('Il est tard {prénom}');
  });

  it('puts the first name in and draws a variant', () => {
    expect(pickGreeting(8, 'Paulin', 0)).toEqual({ title: 'Bonjour Paulin', subtitle: 'Bien dormi ?' });
    expect(pickGreeting(20, 'Gabriel', 0)).toEqual({ title: 'Bonsoir Gabriel', subtitle: 'Belle journée ?' });
    expect(pickGreeting(8, 'Paulin', 0.99).title).toBe('Salut Paulin');
    expect(pickGreeting(8, 'Paulin', 1).title).toBe('Salut Paulin');
  });

  it('uses the useful sub-sentence instead of the usual one', () => {
    expect(pickGreeting(8, 'Paulin', 0, 'Demain, DS de maths.')).toEqual({ title: 'Bonjour Paulin', subtitle: 'Demain, DS de maths.' });
  });

  describe('sub-sentence about the day', () => {
    const today = '2026-12-03'; // a Thursday

    it('names a DS today, tomorrow or within three days', () => {
      expect(contextLine([makeDeadline({ title: 'DS de maths', date: today })], today, 8)).toBe('Aujourd’hui, DS de maths.');
      expect(contextLine([makeDeadline({ title: 'DS de maths', date: '2026-12-04' })], today, 8)).toBe('Demain, DS de maths.');
      expect(contextLine([makeDeadline({ title: 'Composition de physique', date: '2026-12-04' })], today, 8)).toBe(
        'Demain, composition de physique.',
      );
      expect(contextLine([makeDeadline({ title: 'DS de maths', date: '2026-12-06' })], today, 8)).toBe('DS de maths dans 3 jours.');
    });

    it('takes the closest DS, and ignores past and far ones', () => {
      const deadlines = [
        makeDeadline({ id: 'far', title: 'DS loin', date: '2026-12-20' }),
        makeDeadline({ id: 'past', title: 'DS passé', date: '2026-12-01' }),
        makeDeadline({ id: 'b', title: 'DS B', date: '2026-12-05' }),
        makeDeadline({ id: 'a', title: 'DS A', date: '2026-12-04' }),
      ];
      expect(contextLine(deadlines, today, 8)).toBe('Demain, DS A.');
      expect(contextLine([deadlines[0], deadlines[1]], today, 8)).toBeNull();
    });

    it('says « Bon week-end. » during the day on a week-end, after any other useful line', () => {
      expect(contextLine([], '2026-12-05', 10)).toBe('Bon week-end.');
      expect(contextLine([], '2026-12-06', 3)).toBeNull();
      expect(contextLine([], '2026-12-05', 10, 'Séance du jour : suites, 30 min.')).toBe('Séance du jour : suites, 30 min.');
      expect(contextLine([], today, 10)).toBeNull();
    });
  });
});
