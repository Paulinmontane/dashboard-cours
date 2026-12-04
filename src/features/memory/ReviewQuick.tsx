import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { REVIEW_FEELS, type ReviewEntry } from '../../lib/schemas';
import { Button } from '../../ui/Button';
import { inputClass } from '../../ui/styles';
import { FEEL_LABELS } from './journal';

type Props = {
  /** Name of the chapter, for the accessible labels. */
  name: string;
  today: string;
  onLog: (entry: ReviewEntry) => void;
  className?: string;
};

/**
 * « J'ai révisé » in one gesture (V3): a tap opens the three feelings, a second tap notes the revision.
 * The day is today unless another one is chosen (a revision done earlier can be noted too).
 */
export function ReviewQuick({ name, today, onLog, className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today);

  if (!open) {
    return (
      <Button variant="secondary" className={`shrink-0 px-3 ${className}`} onClick={() => setOpen(true)} aria-label={`J’ai révisé : ${name}`}>
        <Check size={15} strokeWidth={2} aria-hidden="true" /> J’ai révisé
      </Button>
    );
  }

  return (
    <div role="group" aria-label={`Ressenti de la révision : ${name}`} className={`flex w-full flex-wrap items-center gap-1.5 ${className}`}>
      {REVIEW_FEELS.map((feel) => (
        <button
          key={feel}
          type="button"
          onClick={() => {
            onLog({ date: date && date <= today ? date : today, feel });
            setOpen(false);
            setDate(today);
          }}
          className="fx-press min-h-11 flex-1 rounded-control border border-border bg-surface px-3 text-sm font-medium text-text hover:border-border-strong sm:min-h-10 sm:flex-none"
        >
          {FEEL_LABELS[feel]}
        </button>
      ))}
      <input
        type="date"
        value={date}
        max={today}
        onChange={(e) => setDate(e.target.value)}
        aria-label="Jour de la révision"
        className={`${inputClass} w-[10.5rem] py-2`}
      />
      <Button variant="ghost" className="h-10 w-10 px-0" onClick={() => setOpen(false)} aria-label="Annuler">
        <X size={16} aria-hidden="true" />
      </Button>
    </div>
  );
}
