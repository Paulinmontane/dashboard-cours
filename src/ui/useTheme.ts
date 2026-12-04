import { create } from 'zustand';
import { applyTheme, readPreference, resolveTheme, systemPrefersDark, writePreference, type Theme, type ThemePreference } from '../lib/theme';

type ThemeState = {
  /** Auto, Clair or Sombre, as chosen. */
  preference: ThemePreference;
  /** The theme drawn right now. */
  theme: Theme;
  setPreference: (preference: ThemePreference) => void;
  /** Kept for compatibility: chooses Clair or Sombre explicitly. */
  setTheme: (theme: Theme) => void;
  /** Switches to the other theme (explicit choice). */
  toggle: () => void;
  /** Called when the device switches between light and dark (only matters in Auto). */
  syncWithSystem: () => void;
};

function initialTheme(preference: ThemePreference): Theme {
  // The boot script of index.html has already applied it; jsdom (tests) has no attribute yet.
  const attribute = typeof document === 'undefined' ? null : document.documentElement.dataset.theme;
  if (attribute === 'light' || attribute === 'dark') return attribute;
  return resolveTheme(preference, systemPrefersDark());
}

const startPreference = readPreference();

/** Current theme (outside the data store: its own key, never exported). */
export const useThemeStore = create<ThemeState>((set, get) => ({
  preference: startPreference,
  theme: initialTheme(startPreference),
  setPreference: (preference) => {
    writePreference(preference);
    const theme = resolveTheme(preference, systemPrefersDark());
    applyTheme(theme);
    set({ preference, theme });
  },
  setTheme: (theme) => get().setPreference(theme),
  toggle: () => get().setPreference(get().theme === 'dark' ? 'light' : 'dark'),
  syncWithSystem: () => {
    if (get().preference !== 'auto') return;
    const theme = resolveTheme('auto', systemPrefersDark());
    if (theme === get().theme) return;
    applyTheme(theme);
    set({ theme });
  },
}));

// In Auto, follow the device when it switches (e.g. dark mode at night on the phone).
if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => useThemeStore.getState().syncWithSystem());
  } catch {
    // Old browsers: the theme follows the device at the next opening.
  }
}

export function useTheme(): Theme {
  return useThemeStore((s) => s.theme);
}
