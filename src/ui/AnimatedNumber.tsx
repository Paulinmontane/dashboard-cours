type Props = {
  value: number;
  /** Text of a value (e.g. `(n) => `${n} h``); integers by default. */
  format?: (value: number) => string;
  /** Kept for compatibility (the formatting function decides the decimals). */
  decimals?: number;
  className?: string;
};

/**
 * A number in tabular figures. V3 design: numbers no longer count up, they are simply written
 * (the name stays so that every screen keeps working).
 */
export function AnimatedNumber({ value, format = String, className = '' }: Props) {
  return <span className={`tabular-nums ${className}`}>{format(value)}</span>;
}
