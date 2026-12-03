import type { Key, ReactNode } from 'react';
import { shares } from './motion';

export type RingSegment = { value: number; color: string; label: string };

type Props = {
  /** Single progress ring: value out of `max` (default 1). */
  value?: number;
  max?: number;
  /** Several parts (e.g. fiches by status), drawn one after the other. */
  segments?: RingSegment[];
  /** Accessible description of the whole ring. */
  label: string;
  size?: number;
  thickness?: number;
  children?: ReactNode;
  /** Kept for compatibility (the ring no longer animates). */
  replayKey?: Key;
  delay?: number;
};

/** Thin progress ring (stroke only, static): ink on a hairline track, alone or in parts. */
export function AnimatedRing({ value = 0, max = 1, segments, label, size = 120, thickness = 6, children }: Props) {
  const radius = (size - thickness) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = segments && segments.filter((s) => s.value > 0).length > 1 ? 0.012 : 0;

  const parts: { from: number; length: number; stroke: string }[] = [];
  if (segments) {
    let from = 0;
    shares(segments.map((s) => s.value)).forEach((share, index) => {
      if (share > 0) parts.push({ from, length: Math.max(0, share - gap), stroke: segments[index].color });
      from += share;
    });
  } else {
    parts.push({ from: 0, length: max > 0 ? Math.min(1, Math.max(0, value / max)) : 0, stroke: 'rgb(var(--c-primary))' });
  }

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={center} cy={center} r={radius} fill="none" strokeWidth={thickness} className="stroke-surface-sunken" />
        {parts
          .filter((part) => part.length > 0)
          .map((part, index) => (
            <circle
              key={index}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              transform={`rotate(${part.from * 360} ${center} ${center})`}
              style={{ stroke: part.stroke }}
              strokeWidth={thickness}
              strokeLinecap={gap ? 'butt' : 'round'}
              strokeDasharray={`${part.length * circumference} ${circumference}`}
            />
          ))}
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>}
    </div>
  );
}
