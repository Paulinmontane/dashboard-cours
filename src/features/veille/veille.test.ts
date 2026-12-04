import { beforeEach, describe, expect, it } from 'vitest';
import { makeDeadline } from '../../test/fixtures';
import {
  eveOfExam,
  eveTitle,
  formatEveTime,
  readEveChecks,
  readEveHidden,
  readVeilleEnabled,
  VEILLE_CHECKS_KEY_PREFIX,
  VEILLE_KEY,
  writeEveChecks,
  writeEveHidden,
  writeVeilleEnabled,
} from './veille';

// Local times: 2026-12-04 is the day of the DS, so the eve is the 3rd.
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);
const ds = makeDeadline({ id: 'ds', date: '2026-12-04' });

describe('eveOfExam', () => {
  it('is not on at 16:59, and is on at 17:00', () => {
    expect(eveOfExam([ds], at(3, 16, 59))).toEqual([]);
    expect(eveOfExam([ds], at(3, 17, 0))).toEqual([ds]);
    expect(eveOfExam([ds], at(3, 23, 59))).toEqual([ds]);
  });

  it('is over at midnight (the DS is today)', () => {
    expect(eveOfExam([ds], at(4, 0, 0))).toEqual([]);
    expect(eveOfExam([ds], at(4, 18))).toEqual([]);
  });

  it('does not start for a DS of the day after tomorrow', () => {
    expect(eveOfExam([ds], at(2, 20))).toEqual([]);
  });

  it('only counts DS, compositions and bac blancs', () => {
    const oral = makeDeadline({ id: 'oral', type: 'oral', date: '2026-12-04' });
    const composition = makeDeadline({ id: 'compo', type: 'composition', date: '2026-12-04' });
    expect(eveOfExam([oral, composition], at(3, 18)).map((d) => d.id)).toEqual(['compo']);
  });

  it('lists every DS of tomorrow, earliest first', () => {
    const late = makeDeadline({ id: 'late', date: '2026-12-04', startTime: '14:00' });
    const early = makeDeadline({ id: 'early', date: '2026-12-04', startTime: '08:00' });
    expect(eveOfExam([late, early], at(3, 18)).map((d) => d.id)).toEqual(['early', 'late']);
  });
});

describe('wording', () => {
  it('writes the title, with the elision', () => {
    expect(eveTitle('DS', 'Maths')).toBe('Demain, DS de maths');
    expect(eveTitle('Composition', 'Histoire')).toBe('Demain, composition d’histoire');
    expect(eveTitle('Bac blanc', undefined)).toBe('Demain, bac blanc');
  });
  it('writes the time', () => {
    expect(formatEveTime('08:00')).toBe('8 h 00');
    expect(formatEveTime('14:30')).toBe('14 h 30');
  });
});

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('is on by default and off when the key says off', () => {
    expect(readVeilleEnabled()).toBe(true);
    writeVeilleEnabled(false);
    expect(localStorage.getItem(VEILLE_KEY)).toBe('off');
    expect(readVeilleEnabled()).toBe(false);
    writeVeilleEnabled(true);
    expect(localStorage.getItem(VEILLE_KEY)).toBeNull();
    expect(readVeilleEnabled()).toBe(true);
  });

  it('keeps the ticks of each DS in its own key, and ignores broken values', () => {
    writeEveChecks('ds', ['fiche', 'materiel']);
    expect(localStorage.getItem(`${VEILLE_CHECKS_KEY_PREFIX}ds`)).toBe('["fiche","materiel"]');
    expect(readEveChecks('ds')).toEqual(['fiche', 'materiel']);
    expect(readEveChecks('other')).toEqual([]);
    localStorage.setItem(`${VEILLE_CHECKS_KEY_PREFIX}bad`, '{not json');
    expect(readEveChecks('bad')).toEqual([]);
    localStorage.setItem(`${VEILLE_CHECKS_KEY_PREFIX}odd`, '["fiche","inconnu"]');
    expect(readEveChecks('odd')).toEqual(['fiche']);
    writeEveChecks('ds', []);
    expect(localStorage.getItem(`${VEILLE_CHECKS_KEY_PREFIX}ds`)).toBeNull();
  });

  it('never throws when the storage fails', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readVeilleEnabled(broken)).toBe(true);
    expect(() => writeVeilleEnabled(false, broken)).not.toThrow();
    expect(readEveChecks('ds', broken)).toEqual([]);
    expect(() => writeEveChecks('ds', ['fiche'], broken)).not.toThrow();
    expect(readEveHidden('2026-12-03', broken)).toBe(false);
    expect(() => writeEveHidden('2026-12-03', broken)).not.toThrow();
  });

  it('remembers « Voir le tableau de bord » for the session', () => {
    expect(readEveHidden('2026-12-03')).toBe(false);
    writeEveHidden('2026-12-03');
    expect(readEveHidden('2026-12-03')).toBe(true);
    expect(readEveHidden('2026-12-04')).toBe(false);
  });
});
