import { useState } from 'react';
import { Link } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { FileText, GraduationCap, Pencil, Plus } from 'lucide-react';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { ProgressBar } from '../../ui/ProgressBar';
import { formatShortDate, todayLocal } from '../../lib/dates';
import type { Deadline, GradeEntry } from '../../lib/schemas';
import { subjectIcon } from '../../lib/subjectIcon';
import { useAppStore } from '../../store/useAppStore';
import { formatGrade } from '../copies/copies';
import { DEADLINE_TYPE_LABELS } from '../deadlines/deadlines';
import { deadlinesToEnter } from '../grades/toEnter';
import { sortSubjects } from '../subjects/subjects';
import { averages, countedGrades, dayMonth, formatAverage, formatDecimal, gradeItems, type GradeItem } from './tracking';

/** What the grade dialog opens on: a grade to correct, a past test to give a mark to, or nothing (a new grade). */
export type GradeTarget = { grade?: GradeEntry; deadline?: Deadline };

/** Notes shown before « Voir toutes les notes ». */
const RECENT_COUNT = 6;

/** « Du 12/09 au 24/11 » : the period the grades cover, from the first to the last grade. */
function periodOf(items: readonly GradeItem[]): string {
  const dates = items.map((item) => item.date).sort();
  if (dates.length === 0) return 'Pas encore de note.';
  const first = dates[0]!;
  const last = dates[dates.length - 1]!;
  const count = `${dates.length} note${dates.length > 1 ? 's' : ''}`;
  return first === last ? `Le ${dayMonth(first)} · ${count}` : `Du ${dayMonth(first)} au ${dayMonth(last)} · ${count}`;
}

/**
 * Grades and estimated averages (P2-M10), on the « Moyennes » page: the general average, the tests waiting for their
 * mark, the average of each subject and the latest grades. Entered here, or taken from the graded copies without typing them again.
 */
export function GradesPanel({ onEdit }: { onEdit: (target: GradeTarget) => void }) {
  const data = useAppStore(useShallow((s) => ({ subjects: s.subjects, grades: s.grades, copies: s.copies, deadlines: s.deadlines })));
  const [showAll, setShowAll] = useState(false);
  const subjects = sortSubjects(data.subjects);
  const items = gradeItems(data);
  const result = averages(items, subjects);
  const subjectOf = (id: string) => subjects.find((s) => s.id === id);

  if (subjects.length === 0) {
    return (
      <EmptyState
        icon={GraduationCap}
        title="Ajoute d’abord tes matières"
        text="Une note appartient à une matière : crée tes matières (avec leur coefficient) pour calculer tes moyennes."
        action={
          <Link to="/matieres" className="text-sm font-medium text-text underline decoration-border-strong underline-offset-4">
            Aller aux matières
          </Link>
        }
      />
    );
  }

  const toEnter = deadlinesToEnter(data, todayLocal());
  const latestFirst = [...items].reverse();
  const shown = showAll ? latestFirst : latestFirst.slice(0, RECENT_COUNT);

  return (
    <>
      <Card aria-labelledby="general-average-title">
        <h2 id="general-average-title" className="flex items-center gap-2 text-heading text-brand">
          Moyenne générale <Badge>estimation</Badge>
        </h2>
        <p className="mt-3 text-hero tabular-nums text-brand">
          {result.general === null ? (
            <span aria-label="Pas encore de moyenne">—</span>
          ) : (
            <>
              {formatDecimal(result.general)}
              <span className="text-heading font-medium text-muted">/20</span>
            </>
          )}
        </p>
        <p className="mt-2 text-sm tabular-nums text-muted">{periodOf(countedGrades(items))}</p>
        <p className="mt-3 text-caption text-muted">
          Moyenne des matières pondérée par leurs coefficients. Le calcul du lycée peut différer (notes non saisies, arrondis, règles du
          conseil de classe). Les notes de tes copies comptent aussi, sans les ressaisir.
        </p>
      </Card>

      {toEnter.length > 0 && (
        <Card flush aria-labelledby="to-enter-title">
          <h2 id="to-enter-title" className="px-5 pt-5 text-heading text-brand sm:px-6 sm:pt-6">
            Notes à saisir
          </h2>
          <ul className="mt-2 divide-y divide-border/70">
            {toEnter.map((deadline) => (
              <li key={deadline.id} className="flex min-h-[56px] items-center gap-3 px-5 py-2 sm:px-6">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{deadline.title}</span>
                  <span className="block truncate text-caption tabular-nums text-muted">
                    {subjectOf(deadline.subjectId)?.name ?? 'Matière'} · {DEADLINE_TYPE_LABELS[deadline.type]} · {formatShortDate(deadline.date)}
                  </span>
                </span>
                <Button variant="secondary" onClick={() => onEdit({ deadline })} className="min-h-11 shrink-0" aria-label={`Saisir la note : ${deadline.title}`}>
                  Saisir la note
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="Aucune note pour l’instant"
          text="Ajoute ta première note, sur 20, sur 10 ou sur un autre barème, avec son coefficient."
          action={
            <Button onClick={() => onEdit({})} className="min-h-11">
              <Plus size={16} aria-hidden="true" /> Ajouter une note
            </Button>
          }
        />
      ) : (
        <>
          <Card aria-labelledby="subject-averages-title">
            <h2 id="subject-averages-title" className="text-heading text-brand">
              Par matière
            </h2>
            <p className="mt-0.5 text-caption text-muted">Sur 20, « — » quand la matière n’a pas encore de note.</p>
            <ul aria-label="Moyenne estimée par matière, sur 20" className="mt-4 flex flex-col gap-3">
              {result.bySubject.map((line) => {
                const subject = subjectOf(line.subjectId)!;
                const Icon = subjectIcon(subject.name);
                const noteCount = line.count === 0 ? 'pas de note' : `${line.count} note${line.count > 1 ? 's' : ''}`;
                return (
                  <li
                    key={line.subjectId}
                    aria-label={`${subject.name}, coef. ${formatDecimal(subject.coef)} : ${noteCount} : ${formatAverage(line.average)}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-muted" />
                      <span className="truncate">{subject.name}</span>
                      <span className="shrink-0 text-caption tabular-nums text-muted">coef. {formatDecimal(subject.coef)}</span>
                    </span>
                    <span className="font-medium tabular-nums">{formatAverage(line.average)}</span>
                    <span className="col-span-2" aria-hidden="true">
                      <ProgressBar value={(line.average ?? 0) / 20} label={subject.name} className="h-1" />
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card aria-labelledby="grades-list-title" flush>
            <div className="flex items-baseline justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
              <h2 id="grades-list-title" className="text-heading text-brand">
                Les notes
              </h2>
              <span className="text-caption tabular-nums text-muted">{items.length} au total</span>
            </div>
            <ul className="mt-2 divide-y divide-border/70">
              {shown.map((item) => (
                <GradeRow
                  key={`${item.source}-${item.id}`}
                  item={item}
                  subjectName={subjectOf(item.subjectId)?.name ?? 'Matière supprimée'}
                  onEdit={() => onEdit({ grade: data.grades.find((g) => g.id === item.id) })}
                />
              ))}
            </ul>
            {latestFirst.length > RECENT_COUNT && (
              <div className="border-t border-border/70 px-5 py-1 sm:px-6">
                <Button variant="ghost" onClick={() => setShowAll(!showAll)} aria-expanded={showAll} className="min-h-11 px-0 hover:bg-transparent">
                  {showAll ? 'Réduire la liste' : `Voir toutes les notes (${latestFirst.length})`}
                </Button>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}

function GradeRow({ item, subjectName, onEdit }: { item: GradeItem; subjectName: string; onEdit: () => void }) {
  const Icon = subjectIcon(subjectName);
  const text = (
    <>
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-muted" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{item.title ?? subjectName}</span>
        <span className="block truncate text-caption tabular-nums text-muted">
          {item.title ? `${subjectName} · ` : ''}
          {formatShortDate(item.date)}
          {item.coef !== 1 ? ` · coef. ${formatDecimal(item.coef)}` : ''}
        </span>
        {item.duplicateOf !== undefined && (
          <span className="mt-1 block text-caption font-medium text-warning">En double avec la copie « {item.duplicateOf} » : pas comptée.</span>
        )}
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-medium tabular-nums">{formatGrade(item.grade)}</span>
        {item.source === 'copy' && (
          <span className="mt-0.5 inline-flex items-center gap-1 text-caption text-muted">
            <FileText size={12} aria-hidden="true" /> copie
          </span>
        )}
      </span>
    </>
  );
  const rowClass = 'flex min-h-[56px] w-full items-center gap-3 px-5 py-2.5 text-left text-sm hover:bg-surface-sunken/60 sm:px-6';
  return (
    <li>
      {item.source === 'copy' ? (
        <Link to={`/copies/${item.id}`} className={rowClass} aria-label={`Ouvrir la copie ${item.title ?? ''}, ${subjectName}, ${formatGrade(item.grade)}`}>
          {text}
        </Link>
      ) : (
        <button type="button" onClick={onEdit} className={rowClass} aria-label={`Corriger : ${item.title ?? subjectName}, ${formatGrade(item.grade)}`}>
          {text}
          <Pencil size={14} aria-hidden="true" className="shrink-0 text-muted" />
        </button>
      )}
    </li>
  );
}
