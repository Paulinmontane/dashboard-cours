import { useState, type FormEvent } from 'react';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { inputClass } from '../../ui/styles';
import { newId } from '../../lib/ids';
import { subjectSchema, type Subject, type SubjectKind } from '../../lib/schemas';
import { KindToggle } from '../mastery/KindToggle';
import { suggestKind } from '../mastery/mastery';

type Props = {
  initial?: Subject;
  defaultColor: string;
  onSubmit: (subject: Subject) => void;
  onCancel: () => void;
};

type Errors = Partial<Record<'name' | 'color' | 'coef', string>>;

// V3 design: no color picker. A new subject gets its default color, an edited one keeps its own (the color stays in the data).

export function SubjectForm({ initial, defaultColor, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const color = initial?.color ?? defaultColor;
  const [coef, setCoef] = useState(String(initial?.coef ?? 1));
  const [kindChoice, setKindChoice] = useState<SubjectKind | undefined>(initial?.kind);
  const [revised, setRevised] = useState(initial?.revisions !== false);
  const [errors, setErrors] = useState<Errors>({});
  // Until a choice is made, the kind suggested by the name is pre-ticked; saving the form confirms it.
  const suggested = suggestKind(name);
  const kind = kindChoice ?? suggested;
  const prefix = initial ? `subject-${initial.id}` : 'subject-new';

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const candidate = {
      id: initial?.id ?? newId(name),
      name,
      color,
      coef: coef.trim() === '' ? Number.NaN : Number(coef.replace(',', '.')),
      ...(initial?.teacherId ? { teacherId: initial.teacherId } : {}),
      ...(kind ? { kind } : {}),
      ...(revised ? {} : { revisions: false }),
    };
    const result = subjectSchema.safeParse(candidate);
    if (!result.success) {
      const next: Errors = {};
      for (const issue of result.error.issues) next[issue.path[0] as keyof Errors] ??= issue.message;
      setErrors(next);
      return;
    }
    onSubmit(result.data);
  }

  return (
    <form className="grid gap-4 sm:grid-cols-[1fr_8rem]" onSubmit={handleSubmit} noValidate>
      <Field label="Nom" htmlFor={`${prefix}-name`} error={errors.name}>
        <input
          id={`${prefix}-name`}
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Histoire-Géo"
          autoFocus
        />
      </Field>
      <Field label="Coefficient" htmlFor={`${prefix}-coef`} error={errors.coef}>
        <input
          id={`${prefix}-coef`}
          type="number"
          min={0.5}
          step={0.5}
          className={inputClass}
          value={coef}
          onChange={(e) => setCoef(e.target.value)}
        />
      </Field>
      <div className="sm:col-span-2">
        <p id={`${prefix}-kind-label`} className="mb-1.5 text-sm font-medium text-text">
          Type de matière
        </p>
        <KindToggle label="Type de matière" value={kind} suggested={kindChoice ? undefined : suggested} onChange={setKindChoice} />
        <p className="mt-1 text-caption text-muted">Les niveaux de maîtrise des chapitres n’ont pas les mêmes mots en sciences et en lettres.</p>
      </div>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm sm:col-span-2">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" checked={revised} onChange={(e) => setRevised(e.target.checked)} />
        <span>
          <span className="font-medium text-text">Dans les révisions</span>
          <span className="block text-caption text-muted">Décoche pour une matière sans fiche ni révision (EPS…) : elle reste dans l’agenda.</span>
        </span>
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit">{initial ? 'Enregistrer' : 'Ajouter la matière'}</Button>
        <Button variant="secondary" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
