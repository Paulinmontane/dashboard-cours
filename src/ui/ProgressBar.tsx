type Props = {
  /** From 0 to 1. */
  value: number;
  label: string;
  /** Ink by default (the single accent); the state colors only when the bar means a state. */
  tone?: 'primary' | 'warning' | 'success' | 'danger';
  className?: string;
  /** Kept for compatibility: the bar no longer fills itself, it is drawn at its value. */
  delay?: number;
};

const fills = {
  primary: 'bg-primary',
  warning: 'bg-warning',
  success: 'bg-success',
  danger: 'bg-danger',
};

/** Thin progress bar: a hairline track and an ink fill (static, no animation). */
export function ProgressBar({ value, label, tone = 'primary', className = 'h-1.5' }: Props) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      className={`overflow-hidden rounded-full bg-surface-sunken ${className}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div className={`h-full rounded-full ${fills[tone]}`} style={{ width: `${percent}%` }} />
    </div>
  );
}
