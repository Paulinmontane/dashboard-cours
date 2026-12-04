// Shared class names for form controls and cards, so every screen looks the same.
export const inputClass =
  'w-full rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text placeholder:text-muted/80 transition-colors duration-200 hover:border-border-strong/50 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/10';

export type CardTone = 'default' | 'danger' | 'warning' | 'success' | 'accent';

/** Border and background of a card for each tone (kept separate so they never conflict). */
export const cardToneClasses: Record<CardTone, string> = {
  default: 'border-border/70 bg-surface',
  danger: 'border-danger/20 bg-danger-soft/60',
  /** Quiet emphasis (compositions): a deeper cream, not a color. */
  accent: 'border-border bg-accent',
  warning: 'border-warning/20 bg-warning-soft/60',
  success: 'border-success/20 bg-success-soft/60',
};

/** Card surface: hairline border and the soft shadow of the theme (index.css `.surface-card`). */
export const cardBaseClass = 'surface-card rounded-card border';

export const cardClass = `${cardBaseClass} ${cardToneClasses.default} p-5 sm:p-6`;

/** Floating layers (menus, popovers, dialogs). */
export const popClass = 'rounded-card border border-border bg-surface-raised shadow-pop';
