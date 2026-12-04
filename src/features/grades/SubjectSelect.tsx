import { Field } from '../../ui/Field';
import { inputClass } from '../../ui/styles';
import type { Subject } from '../../lib/schemas';

/** Choice of a subject for a card of « Moyennes » (simulator, curve): a labelled list, large enough for a thumb. */
export function SubjectSelect({
  id,
  label,
  subjects,
  value,
  onChange,
  className = '',
}: {
  id: string;
  label: string;
  subjects: readonly Subject[];
  value: string;
  onChange: (subjectId: string) => void;
  className?: string;
}) {
  return (
    <Field label={label} htmlFor={id} className={className}>
      <select id={id} className={`${inputClass} min-h-11`} value={value} onChange={(e) => onChange(e.target.value)}>
        {subjects.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </Field>
  );
}
