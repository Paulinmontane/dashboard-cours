import { useEffect, useId, useState } from 'react';
import { inputClass } from '../../ui/styles';
import { DEADLINE_NOTES_MAX_LENGTH, type Deadline } from '../../lib/schemas';
import { upsertDeadline } from '../../store/operations';
import { useAppStore } from '../../store/useAppStore';
import { setDeadlineNotes } from './topics';

/** « Consignes » of a DS (format, length, what the teacher asked): plain text, saved when the field is left. */
export function DeadlineNotes({ deadline }: { deadline: Deadline }) {
  const update = useAppStore((s) => s.update);
  const [text, setText] = useState(deadline.notes ?? '');
  const fieldId = useId();
  // Another device (or the undo) changed the text: show it.
  useEffect(() => setText(deadline.notes ?? ''), [deadline.notes]);

  function save() {
    if (text === (deadline.notes ?? '')) return;
    update((data) => {
      const current = data.deadlines.find((d) => d.id === deadline.id);
      return current ? upsertDeadline(data, setDeadlineNotes(current, text)) : data;
    });
  }

  return (
    <div>
      <label htmlFor={fieldId} className="sr-only">
        Consignes du DS
      </label>
      <textarea
        id={fieldId}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        rows={Math.min(8, Math.max(3, text.split('\n').length + 1))}
        maxLength={DEADLINE_NOTES_MAX_LENGTH}
        placeholder="Ex. : introduction, trois parties, conclusion ; environ 3 pages"
        className={`${inputClass} resize-y text-base sm:text-sm`}
      />
    </div>
  );
}
