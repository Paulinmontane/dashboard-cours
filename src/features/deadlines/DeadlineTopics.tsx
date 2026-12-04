import { useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '../../ui/Button';
import { ProgressBar } from '../../ui/ProgressBar';
import { inputClass } from '../../ui/styles';
import type { Deadline } from '../../lib/schemas';
import { upsertDeadline } from '../../store/operations';
import { useAppStore } from '../../store/useAppStore';
import { addTopics, removeTopic, setTopicDone, topicProgress, topicRows, topicSummary } from './topics';

type Props = {
  deadline: Deadline;
  /** Only the checks (no field, no removal): the eve of a DS, the home screen. */
  readOnly?: boolean;
  className?: string;
};

/**
 * « Thèmes à réviser » of a DS: the student types the themes (one by one, or a pasted list) and checks those
 * already revised, whatever the fiches made so far.
 */
export function DeadlineTopics({ deadline, readOnly = false, className = '' }: Props) {
  const update = useAppStore((s) => s.update);
  const [text, setText] = useState('');
  const fieldId = useId();
  const rows = topicRows(deadline);
  const progress = topicProgress(deadline);
  const summary = topicSummary(deadline);

  /** Applies a change to the stored DS (read again inside the change, never a stale copy). */
  function change(transform: (d: Deadline) => Deadline) {
    update((data) => {
      const current = data.deadlines.find((d) => d.id === deadline.id);
      return current ? upsertDeadline(data, transform(current)) : data;
    });
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!text.trim()) return;
    change((d) => addTopics(d, text));
    setText('');
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter adds the theme; Shift+Entrée goes to the next line (a list typed by hand).
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className={className}>
      {summary && (
        <div className="mb-2 flex items-center gap-3">
          <ProgressBar
            className="h-1.5 flex-1"
            value={progress.ratio}
            tone={progress.ratio === 1 ? 'success' : 'primary'}
            label={`Thèmes révisés pour ${deadline.title}`}
          />
          <span className="shrink-0 text-caption font-medium tabular-nums text-muted">{summary}</span>
        </div>
      )}

      {rows.length > 0 && (
        <ul className="flex flex-col" aria-label={`Thèmes de ${deadline.title}`}>
          {rows.map((row) => (
            <li key={row.label} className="flex items-center gap-2">
              <label className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm text-text">
                <input
                  type="checkbox"
                  checked={row.done}
                  onChange={() => change((d) => setTopicDone(d, row.label, !row.done))}
                  className="h-[18px] w-[18px] shrink-0 accent-primary"
                  aria-label={`${row.label} révisé`}
                />
                <span className={`min-w-0 break-words ${row.done ? 'text-muted line-through' : ''}`}>{row.label}</span>
              </label>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => change((d) => removeTopic(d, row.label))}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-muted"
                  aria-label={`Retirer ${row.label}`}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!readOnly && (
        <form onSubmit={submit} className="mt-2 flex items-start gap-2">
          <label htmlFor={fieldId} className="sr-only">
            Ajouter un thème
          </label>
          <textarea
            id={fieldId}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={rows.length === 0 ? 'Un thème, ex. : Suites et limites' : 'Ajouter un thème'}
            className={`${inputClass} min-h-11 resize-none text-base sm:text-sm`}
            enterKeyHint="done"
          />
          <Button type="submit" variant="secondary" className="min-h-11 shrink-0" disabled={!text.trim()} aria-label="Ajouter le thème">
            <Plus size={16} aria-hidden="true" /> <span className="hidden sm:inline">Ajouter</span>
          </Button>
        </form>
      )}
      {!readOnly && rows.length === 0 && (
        <p className="mt-1.5 text-caption text-muted">Entrée pour ajouter. Tu peux aussi coller une liste, un thème par ligne.</p>
      )}
    </div>
  );
}
