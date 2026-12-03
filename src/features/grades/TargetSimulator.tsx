import { useState } from 'react';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { inputClass } from '../../ui/styles';
import { countedGrades, formatDecimal, on20, parseDecimal, weightedAverage, type GradeItem } from '../tracking/tracking';
import type { Subject } from '../../lib/schemas';
import { SubjectSelect } from './SubjectSelect';
import { startSubject, targetGrade, targetVerdict } from './simulator';

/**
 * « Note à viser » : the mark to get at the next test to reach an average in a subject.
 * The calculation is `targetGrade` (pure); this card only reads the marks and shows the answer plainly.
 */
export function TargetSimulator({ subjects, items }: { subjects: readonly Subject[]; items: readonly GradeItem[] }) {
  const counted = countedGrades(items);
  const [chosen, setChosen] = useState<string>();
  const [objective, setObjective] = useState('14');
  const [coef, setCoef] = useState('1');
  const subjectId = startSubject(chosen, subjects, new Set(counted.map((item) => item.subjectId)));
  const own = counted.filter((item) => item.subjectId === subjectId);
  const scored = own.map((item) => ({ grade: on20(item.grade), coef: item.coef }));
  const current = weightedAverage(own.map((item) => ({ grade: item.grade, coef: item.coef })));

  const goal = parseDecimal(objective);
  const nextCoef = parseDecimal(coef);
  const goalError = goal === null || goal > 20 ? 'Un objectif de 0 à 20, par exemple 14.' : undefined;
  const coefError = nextCoef === null || nextCoef <= 0 || nextCoef > 100 ? 'Un coefficient plus grand que 0 (1, 2, 0,5…).' : undefined;
  const needed = !goalError && !coefError ? targetGrade(scored, goal!, nextCoef!) : null;
  const verdict = needed === null ? undefined : targetVerdict(needed);

  return (
    <Card aria-labelledby="target-title">
      <h2 id="target-title" className="text-heading text-brand">
        Note à viser
      </h2>
      <p className="mt-0.5 text-caption text-muted">La note à avoir au prochain contrôle pour atteindre la moyenne que tu veux dans une matière.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_8rem_10rem]">
        <SubjectSelect id="target-subject" label="Matière du simulateur" subjects={subjects} value={subjectId} onChange={setChosen} className="col-span-2 sm:col-span-1" />
        <Field label="Objectif (sur 20)" htmlFor="target-objective" error={goalError}>
          <input id="target-objective" inputMode="decimal" autoComplete="off" className={`${inputClass} min-h-11`} value={objective} onChange={(e) => setObjective(e.target.value)} />
        </Field>
        <Field label="Coef. du prochain contrôle" htmlFor="target-coef" error={coefError}>
          <input id="target-coef" inputMode="decimal" autoComplete="off" className={`${inputClass} min-h-11`} value={coef} onChange={(e) => setCoef(e.target.value)} />
        </Field>
      </div>

      <div className="mt-5" aria-live="polite" data-testid="target-result">
        {verdict?.kind === 'needed' && (
          <p className="text-hero tabular-nums text-brand">
            {formatDecimal(verdict.needed)}
            <span className="text-heading font-medium text-muted">/20</span>
          </p>
        )}
        {verdict?.kind === 'assured' && <p className="text-heading text-brand">Objectif déjà assuré</p>}
        {verdict?.kind === 'impossible' && (
          <p className="text-heading tabular-nums text-brand">Impossible au prochain contrôle seul : il faudrait {formatDecimal(verdict.needed)}.</p>
        )}
        {verdict === undefined && <p className="text-sm text-muted">Remplis l’objectif et le coefficient pour voir la note à viser.</p>}
        <p className="mt-2 text-caption tabular-nums text-muted">
          {own.length === 0
            ? 'Pas encore de note dans cette matière : il suffit de viser l’objectif.'
            : `Avec tes ${own.length} note${own.length > 1 ? 's' : ''} (moyenne actuelle ${formatDecimal(current ?? 0)}/20).`}
        </p>
      </div>
    </Card>
  );
}
