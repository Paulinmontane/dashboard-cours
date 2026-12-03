import { describe, expect, it } from 'vitest';
import { cleanFirstName, DEFAULT_FIRST_NAME, FIRST_NAME_KEY, firstNameFromUrl, readFirstName, writeFirstName } from './firstName';
import { STORAGE_KEY } from '../store/migrations';

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
    values,
  };
}

describe('first name of the greeting', () => {
  it('uses its own key, outside the data store, and Paulin by default', () => {
    expect(FIRST_NAME_KEY).not.toBe(STORAGE_KEY);
    expect(DEFAULT_FIRST_NAME).toBe('Paulin');
    expect(readFirstName(memoryStorage())).toBe('Paulin');
  });

  it('remembers a new first name, and goes back to Paulin when it is erased', () => {
    const storage = memoryStorage();
    expect(writeFirstName('  gabriel ', storage)).toBe('Gabriel');
    expect(readFirstName(storage)).toBe('Gabriel');
    expect(writeFirstName('', storage)).toBe('Paulin');
    expect(storage.values.has(FIRST_NAME_KEY)).toBe(false);
  });

  it('accepts accents, hyphens and apostrophes, and refuses the rest', () => {
    expect(cleanFirstName('Jean-Éloi')).toBe('Jean-Éloi');
    expect(cleanFirstName('Zoé d’Aubigny')).toBe('Zoé d’Aubigny');
    expect(cleanFirstName('<script>')).toBeNull();
    expect(cleanFirstName('123')).toBeNull();
    expect(cleanFirstName(undefined)).toBeNull();
    expect(cleanFirstName('A'.repeat(40))).toHaveLength(24);
  });

  it('reads a first name given by a link, before or after the #', () => {
    expect(firstNameFromUrl({ search: '?nom=Gabriel', hash: '#/' })).toBe('Gabriel');
    expect(firstNameFromUrl({ search: '', hash: '#/?nom=lucie' })).toBe('Lucie');
    expect(firstNameFromUrl({ search: '', hash: '#/agenda' })).toBeNull();
    expect(firstNameFromUrl({ search: '?nom=%3Cb%3E', hash: '' })).toBeNull();
  });
});
