// First name of the greeting (« Bonjour Paulin »), V3. It lives in its own localStorage key, outside the data
// store, like the theme: never exported, never synchronized, never a STORAGE_KEY change. Default: Paulin.
export const FIRST_NAME_KEY = 'dashboard-cours:prenom';
export const DEFAULT_FIRST_NAME = 'Paulin';
const MAX_LENGTH = 24;

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem' | 'removeItem'>;

function defaultStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

/** A clean first name (letters, spaces, hyphens, apostrophes; 24 characters at most), or null. */
export function cleanFirstName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/\s+/g, ' ').trim().slice(0, MAX_LENGTH).trim();
  if (!trimmed || !/^[\p{L}][\p{L}\s'’-]*$/u.test(trimmed)) return null;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** The stored first name, or Paulin. */
export function readFirstName(storage: ReadableStorage | undefined = defaultStorage()): string {
  try {
    return cleanFirstName(storage?.getItem(FIRST_NAME_KEY)) ?? DEFAULT_FIRST_NAME;
  } catch {
    return DEFAULT_FIRST_NAME;
  }
}

/** Remembers the first name (an empty or invalid one goes back to the default). Never throws. */
export function writeFirstName(value: string, storage: WritableStorage | undefined = defaultStorage()): string {
  const name = cleanFirstName(value);
  try {
    if (name) storage?.setItem(FIRST_NAME_KEY, name);
    else storage?.removeItem(FIRST_NAME_KEY);
  } catch {
    // Private mode: the name is used for this visit only.
  }
  return name ?? DEFAULT_FIRST_NAME;
}

/** First name given by a link (`?nom=Gabriel`, before or inside the `#` part), or null. */
export function firstNameFromUrl(location: Pick<Location, 'search' | 'hash'>): string | null {
  const hashQuery = location.hash.includes('?') ? location.hash.slice(location.hash.indexOf('?')) : '';
  for (const query of [location.search, hashQuery]) {
    const value = new URLSearchParams(query).get('nom');
    const name = cleanFirstName(value);
    if (name) return name;
  }
  return null;
}
