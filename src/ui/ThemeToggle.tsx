import { Monitor, Moon, Sun } from 'lucide-react';
import { useThemeStore } from './useTheme';

type Props = { className?: string; withLabel?: boolean };

/** One button that switches to the other theme (an explicit Clair or Sombre choice). The icon simply changes. */
export function ThemeToggle({ className = '', withLabel = false }: Props) {
  const theme = useThemeStore((s) => s.theme);
  const toggle = useThemeStore((s) => s.toggle);
  const dark = theme === 'dark';
  const Icon = dark ? Moon : Sun;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={withLabel ? undefined : 'Thème sombre'}
      title={dark ? 'Passer au thème clair' : 'Passer au thème sombre'}
      className={`fx-press inline-flex items-center gap-2.5 rounded-control text-sm font-medium text-muted hover:bg-surface-sunken hover:text-text ${className}`}
    >
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      {withLabel && <span>Thème sombre</span>}
    </button>
  );
}

/** « Auto » / « Clair » / « Sombre » choice for the settings screen (Auto follows the device). */
export function ThemeSwitch() {
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);
  const options = [
    { value: 'auto', label: 'Auto', icon: Monitor },
    { value: 'light', label: 'Clair', icon: Sun },
    { value: 'dark', label: 'Sombre', icon: Moon },
  ] as const;
  return (
    <div role="group" aria-label="Thème" className="inline-flex rounded-control bg-surface-sunken p-1">
      {options.map(({ value, label, icon: Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => setPreference(value)}
            className={`fx-press inline-flex min-h-10 items-center gap-2 rounded-[0.55rem] px-4 text-sm font-medium ${
              active ? 'bg-surface text-text shadow-card' : 'text-muted hover:text-text'
            }`}
          >
            <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
