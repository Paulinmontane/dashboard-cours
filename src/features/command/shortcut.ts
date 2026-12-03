import { useEffect } from 'react';

/** Ctrl+K (Cmd+K on a Mac) opens and closes the palette. */
export function useCommandShortcut(toggle: () => void): void {
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        toggle();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [toggle]);
}

/** « Ctrl K » or « ⌘ K », depending on the device. */
export function shortcutLabel(): string {
  const mac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || '');
  return mac ? '⌘ K' : 'Ctrl K';
}
