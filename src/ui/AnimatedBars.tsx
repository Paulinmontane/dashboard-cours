import { type Key } from 'react';
import { barRatios } from './motion';

export type BarDatum = {
  /** Short label under (or beside) the bar, e.g. « Lun ». */
  label: string;
  value: number;
  /** Text of the value (tooltip, screen readers); the raw number by default. */
  valueLabel?: string;
  /** Longer label for the tooltip and screen readers, e.g. « Lundi 24 novembre ». */
  title?: string;
  /** CSS color of this bar; the ink (single accent) by default. */
  color?: string;
  /** Highlights a bar (e.g. today). */
  highlight?: boolean;
};

type Props = {
  data: BarDatum[];
  /** Accessible name of the chart. */
  label: string;
  /** Scale maximum (e.g. 20 for grades); the largest value by default. */
  max?: number;
  orientation?: 'vertical' | 'horizontal';
  /** Changing it redraws the chart (e.g. another week). */
  replayKey?: Key;
  /** Height of the plot area in px (vertical bars). */
  height?: number;
  /** Many thin bars (e.g. 30 days on a phone): small gaps, and only the non-empty labels are written. */
  dense?: boolean;
  className?: string;
};

// Ink fill (the single accent) on a hairline track. A highlighted bar (today) is full ink, the others a little lighter.
const INK = 'rgb(var(--c-primary))';
const INK_SOFT = 'rgb(var(--c-primary) / 0.55)';

/** Where a tooltip sits so it never leaves the chart: from the left edge, centered, or from the right edge. */
const tooltipAlign = {
  start: 'left-0',
  center: 'left-1/2 -translate-x-1/2',
  end: 'right-0',
};

function alignOf(index: number, count: number): keyof typeof tooltipAlign {
  if (count < 3) return 'center';
  if (index < Math.floor(count / 3)) return 'start';
  return index >= count - Math.ceil(count / 3) ? 'end' : 'center';
}

function Tooltip({ datum, align = 'center' }: { datum: BarDatum; align?: keyof typeof tooltipAlign }) {
  return (
    <span
      role="presentation"
      className={`pointer-events-none absolute bottom-full z-10 mb-2 ${tooltipAlign[align]} w-max max-w-[min(15rem,70vw)] rounded-control border border-border bg-surface-raised px-2 py-1 text-caption text-text opacity-0 shadow-pop group-hover:opacity-100 group-focus-visible:opacity-100`}
    >
      <span className="font-semibold">{datum.valueLabel ?? datum.value}</span>
      {datum.title && <span className="text-muted"> · {datum.title}</span>}
    </span>
  );
}

/**
 * Thin static bars in ink (V3 design: no gradient, no animation), with the value on hover and keyboard focus.
 * Used for the revision time of the week and for the charts of « Cycle et suivi » (P2-M10): two bars may share a label (two grades of the same day).
 */
export function AnimatedBars({ data, label, max, orientation = 'vertical', replayKey, height = 140, dense = false, className = '' }: Props) {
  const ratios = barRatios(
    data.map((d) => d.value),
    max,
  );
  const anyHighlight = data.some((d) => d.highlight);
  const fillOf = (datum: BarDatum) => datum.color ?? (anyHighlight && !datum.highlight ? INK_SOFT : INK);

  if (orientation === 'horizontal') {
    return (
      <ul key={replayKey} aria-label={label} className={`flex flex-col gap-2.5 ${className}`}>
        {data.map((datum, index) => {
          const percent = Math.round(ratios[index] * 100);
          return (
            <li
              key={`${index}-${datum.label}`}
              tabIndex={0}
              aria-label={`${datum.title ?? datum.label} : ${datum.valueLabel ?? datum.value}`}
              className="group grid grid-cols-[minmax(0,7rem)_1fr_auto] items-center gap-3 rounded-control text-sm"
            >
              <span className="truncate text-muted">{datum.label}</span>
              <span className="relative h-1.5 rounded-full bg-surface-sunken">
                <Tooltip datum={datum} align="end" />
                <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${percent}%`, background: fillOf(datum) }} />
              </span>
              <span className="tabular-nums text-caption font-medium text-text">{datum.valueLabel ?? datum.value}</span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul key={replayKey} aria-label={label} className={`flex items-end ${dense ? 'gap-0.5 sm:gap-1' : 'gap-2 sm:gap-3'} ${className}`}>
      {data.map((datum, index) => {
        const percent = Math.round(ratios[index] * 100);
        return (
          <li
            key={`${index}-${datum.label}`}
            tabIndex={0}
            aria-label={`${datum.title ?? datum.label} : ${datum.valueLabel ?? datum.value}`}
            className={`group flex min-w-0 flex-1 flex-col items-center gap-2 outline-offset-4 ${dense ? 'rounded-sm' : 'rounded-control'}`}
          >
            <span className="relative flex w-full justify-center" style={{ height }}>
              <Tooltip datum={datum} align={alignOf(index, data.length)} />
              <span className={`absolute inset-x-0 bottom-0 mx-auto h-full w-full ${dense ? 'max-w-[0.75rem] rounded-[0.15rem]' : 'max-w-[1.5rem] rounded-[0.4rem]'} bg-surface-sunken`} />
              <span
                className={`absolute inset-x-0 bottom-0 mx-auto w-full ${dense ? 'max-w-[0.75rem] rounded-[0.15rem]' : 'max-w-[1.5rem] rounded-[0.4rem]'}`}
                style={{ height: `${percent}%`, background: fillOf(datum) }}
              />
            </span>
            <span
              className={`h-[1.1rem] whitespace-nowrap text-caption tabular-nums ${datum.highlight ? 'font-semibold text-text' : 'text-muted'}`}
              aria-hidden="true"
            >
              {datum.label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
