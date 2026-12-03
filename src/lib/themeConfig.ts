// Theme constants and the anti-flash boot script, without browser types (also used by vite.config.ts).
import { chromeColors, type ThemeName } from '../ui/tokens';

/** Theme actually drawn: light (cream paper) or dark (true black). */
export type Theme = ThemeName;

/** What the person chose (V3): « Auto » follows the device (light by day, dark at night if the phone does so). */
export type ThemePreference = 'auto' | Theme;

export const THEME_KEY = 'dashboard-cours:theme';
/** Choice of a first visit: Auto (DESIGN.md). */
export const DEFAULT_PREFERENCE: ThemePreference = 'auto';
/** Theme of the manifest and of the first paint when the device gives no preference. */
export const DEFAULT_THEME: Theme = 'light';

export function parsePreference(value: unknown): ThemePreference {
  return value === 'light' || value === 'dark' || value === 'auto' ? value : DEFAULT_PREFERENCE;
}

/** The theme to draw for a choice, given whether the device prefers dark. */
export function resolveTheme(preference: ThemePreference, prefersDark: boolean): Theme {
  if (preference === 'auto') return prefersDark ? 'dark' : 'light';
  return preference;
}

/**
 * Inline script run by index.html before the first paint, so the page never flashes in the wrong
 * theme. Same rules as `readPreference`, `resolveTheme` and `applyTheme` (theme.ts), written in plain ES5.
 */
export function themeBootScript(): string {
  return [
    '(function(){var p;',
    `try{p=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}`,
    `if(p!=='light'&&p!=='dark'&&p!=='auto')p=${JSON.stringify(DEFAULT_PREFERENCE)};`,
    'var t=p;if(p==="auto"){var m=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)");t=m&&m.matches?"dark":"light";}',
    'var d=document.documentElement;d.setAttribute("data-theme",t);d.style.colorScheme=t;',
    `var c=${JSON.stringify(chromeColors)};`,
    'var e=document.querySelector(\'meta[name="theme-color"]\');if(e)e.setAttribute("content",c[t]);',
    '})();',
  ].join('');
}
