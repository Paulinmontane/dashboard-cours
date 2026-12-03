import { FICHE_STATUSES, type FicheStatus } from '../../lib/schemas';
import { STATUS_LABELS } from './fiches';

type Props = {
  value: FicheStatus;
  onChange: (status: FicheStatus) => void;
  /** Accessible name of the group, e.g. « Statut de la fiche ». */
  label: string;
  compact?: boolean;
};

/** « À revoir / Moyen / Maîtrisée » toggle, for a fiche or a chapter. */
export function StatusPicker({ value, onChange, label, compact = false }: Props) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {FICHE_STATUSES.map((status) => {
        const active = value === status;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(status)}
            className={`fx-press rounded-full border font-medium ${compact ? 'min-h-9 px-3 py-1 text-[0.75rem]' : 'min-h-11 px-4 py-1.5 text-caption sm:min-h-10'} ${
              active ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted hover:border-border-strong/60 hover:text-text'
            }`}
          >
            {STATUS_LABELS[status]}
          </button>
        );
      })}
    </div>
  );
}
