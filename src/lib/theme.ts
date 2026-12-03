// Theme chosen by hand: Auto, Clair or Sombre (V3, DESIGN.md). It lives in its own localStorage key, outside
// the data store: it is never exported nor imported with the data, and it is not a STORAGE_KEY change.
import { chromeColors } from '../ui/tokens';
import { DEFAULT_PREFERENCE, parsePreference, resolveTheme, THEME_KEY, type Theme, type ThemePreference } from './themeConfig';

export {
  DEFAULT_PREFERENCE,
  DEFAULT_THEME,
  parsePreference,
  resolveTheme,
  THEME_KEY,
  themeBootScript,
  type Theme,
  type ThemePreference,
} from './themeConfig';

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

function defaultStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

/** Stored choice, or Auto when nothing valid is stored or the storage is unavailable. */
export function readPreference(storage: ReadableStorage | undefined = defaultStorage()): ThemePreference {
  try {
    return parsePreference(storage?.getItem(THEME_KEY));
  } catch {
    return DEFAULT_PREFERENCE;
  }
}

/** Remembers the choice; silently does nothing when the storage is unavailable (private mode, quota). */
export function writePreference(preference: ThemePreference, storage: WritableStorage | undefined = defaultStorage()): void {
  try {
    storage?.setItem(THEME_KEY, preference);
  } catch {
    // The theme simply falls back to Auto next time.
  }
}

/** Whether the device asks for a dark interface right now. */
export function systemPrefersDark(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

/** The theme to draw for the stored choice. */
export function readTheme(storage?: ReadableStorage): Theme {
  return resolveTheme(readPreference(storage), systemPrefersDark());
}

/** Sets `data-theme`, `color-scheme` and the browser chrome color on the page. */
export function applyTheme(theme: Theme, doc: Document = document): void {
  const root = doc.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', chromeColors[theme]);
}
