import { afterEach, describe, expect, it } from 'vitest';
import { chromeColors } from '../ui/tokens';
import { applyTheme, DEFAULT_PREFERENCE, parsePreference, readPreference, resolveTheme, THEME_KEY, themeBootScript, writePreference } from './theme';
import { STORAGE_KEY } from '../store/migrations';

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    values,
  };
}

const throwingStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('quota');
  },
};

describe('theme', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.head.innerHTML = '';
  });

  it('uses its own key, distinct from the data store', () => {
    expect(THEME_KEY).toBe('dashboard-cours:theme');
    expect(THEME_KEY).not.toBe(STORAGE_KEY);
  });

  it('defaults to Auto on a first visit', () => {
    expect(DEFAULT_PREFERENCE).toBe('auto');
    expect(readPreference(memoryStorage())).toBe('auto');
  });

  it('reads a stored choice and ignores unknown values', () => {
    expect(readPreference(memoryStorage({ [THEME_KEY]: 'light' }))).toBe('light');
    expect(readPreference(memoryStorage({ [THEME_KEY]: 'dark' }))).toBe('dark');
    expect(readPreference(memoryStorage({ [THEME_KEY]: 'auto' }))).toBe('auto');
    expect(readPreference(memoryStorage({ [THEME_KEY]: 'blue' }))).toBe(DEFAULT_PREFERENCE);
    expect(parsePreference(undefined)).toBe(DEFAULT_PREFERENCE);
  });

  it('follows the device in Auto, and the choice otherwise', () => {
    expect(resolveTheme('auto', true)).toBe('dark');
    expect(resolveTheme('auto', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('never throws when the storage is unavailable', () => {
    expect(readPreference(throwingStorage)).toBe(DEFAULT_PREFERENCE);
    expect(() => writePreference('light', throwingStorage)).not.toThrow();
    expect(readPreference(undefined)).toBe(DEFAULT_PREFERENCE);
  });

  it('writes the choice under its key only', () => {
    const storage = memoryStorage();
    writePreference('light', storage);
    expect([...storage.values.entries()]).toEqual([[THEME_KEY, 'light']]);
  });

  it('applies the theme to the page and the browser chrome', () => {
    document.head.innerHTML = '<meta name="theme-color" content="#000000" />';
    applyTheme('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(chromeColors.light);
  });

  it('boot script applies the stored theme before the app starts', () => {
    document.head.innerHTML = '<meta name="theme-color" content="#000000" />';
    localStorage.setItem(THEME_KEY, 'light');
    new Function(themeBootScript())();
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(chromeColors.light);

    // Unknown value: Auto, which follows the device (light in jsdom, which has no dark preference).
    localStorage.setItem(THEME_KEY, 'nonsense');
    new Function(themeBootScript())();
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
  });
});
