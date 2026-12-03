import { AnimatedNumber } from '../../ui/AnimatedNumber';
import { AnimatedRing } from '../../ui/AnimatedRing';
import { shares } from '../../ui/motion';
import { FICHE_STATUSES, type Fiche, type FicheStatus } from '../../lib/schemas';
import { statusBreakdown } from '../../lib/stats';
import { STATUS_COLORS, STATUS_LABELS } from './fiches';

function describe(counts: Record<FicheStatus, number>): string {
  return FICHE_STATUSES.map((status) => `${counts[status]} ${STATUS_LABELS[status].toLowerCase()}`).join(', ');
}

/** Thin ring of the fiches by status (shades of ink), with the total in the middle and a quiet legend. */
export function StatusRing({ fiches, size = 132 }: { fiches: Fiche[]; size?: number }) {
  const counts = statusBreakdown(fiches);
  return (
    <div className="flex flex-wrap items-center gap-6">
      <AnimatedRing
        size={size}
        thickness={8}
        label={`${counts.total} fiche${counts.total > 1 ? 's' : ''} : ${describe(counts)}`}
        segments={FICHE_STATUSES.map((status) => ({ value: counts[status], color: STATUS_COLORS[status], label: STATUS_LABELS[status] }))}
      >
        <span className="text-title font-semibold leading-none tabular-nums text-text">
          <AnimatedNumber value={counts.total} />
        </span>
        <span className="mt-1 text-caption text-muted">fiche{counts.total > 1 ? 's' : ''}</span>
      </AnimatedRing>
      <ul className="flex min-w-[9rem] flex-col gap-2 text-sm" aria-hidden="true">
        {FICHE_STATUSES.map((status) => (
          <li key={status} className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[status] }} />
            <span className="flex-1 text-muted">{STATUS_LABELS[status]}</span>
            <span className="font-medium tabular-nums text-text">
              <AnimatedNumber value={counts[status]} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Thin stacked bar of the fiches by status (shades of ink, static). */
export function StatusBar({ fiches }: { fiches: Fiche[] }) {
  const counts = statusBreakdown(fiches);
  const parts = shares(FICHE_STATUSES.map((status) => counts[status]));
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-surface-sunken" role="img" aria-label={`Fiches : ${describe(counts)}`}>
      {counts.total > 0 && (
        <div className="flex h-full gap-0.5">
          {FICHE_STATUSES.map((status, index) =>
            parts[index] > 0 ? (
              <span key={status} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${parts[index] * 100}%`, backgroundColor: STATUS_COLORS[status] }} />
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}
