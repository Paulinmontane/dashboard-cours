import type { LucideIcon } from 'lucide-react';

export type SegmentedOption<T extends string> = { value: T; label: string; icon?: LucideIcon };

type Props<T extends string> = {
  /** Accessible name of the group. */
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  /** Stretches the options to the full width (phone forms). */
  wide?: boolean;
  className?: string;
};

/**
 * Segmented control (onglets) of the design system: a sunken track, the chosen option on white paper.
 * Each option is a toggle button (`aria-pressed`), large enough for a thumb (44 px on a phone).
 */
export function Segmented<T extends string>({ label, options, value, onChange, wide = false, className = '' }: Props<T>) {
  return (
    <div role="group" aria-label={label} className={`${wide ? 'flex' : 'inline-flex'} rounded-control bg-surface-sunken p-1 ${className}`}>
      {options.map(({ value: option, label: optionLabel, icon: Icon }) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className={`fx-press inline-flex min-h-11 items-center justify-center gap-2 rounded-[0.55rem] px-4 text-sm font-medium sm:min-h-10 ${wide ? 'flex-1' : ''} ${
              active ? 'bg-surface text-text shadow-card' : 'text-muted hover:text-text'
            }`}
          >
            {Icon && <Icon size={16} strokeWidth={1.75} aria-hidden="true" />}
            <span>{optionLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
