import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

/** Ink button (the single accent), paper button, red button for destructive actions, and a quiet text button. */
const variants: Record<Variant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary-strong',
  secondary: 'border border-border bg-surface text-text hover:border-border-strong/50 hover:bg-surface-sunken',
  danger: 'border border-danger/25 bg-danger-soft text-danger hover:border-danger/50',
  ghost: 'text-muted hover:bg-surface-sunken hover:text-text',
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant };

export function Button({ variant = 'primary', className = '', type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={`fx-press inline-flex min-h-10 items-center justify-center gap-1.5 rounded-control px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${className}`}
      {...rest}
    />
  );
}
