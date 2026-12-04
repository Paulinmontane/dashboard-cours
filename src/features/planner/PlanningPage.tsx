import { Link } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { CalendarClock, ListChecks, Pencil } from 'lucide-react';
import { DeadlineTopics } from '../deadlines/DeadlineTopics';
import { Badge } from '../../ui/Badge';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { PageHeader } from '../../ui/PageHeader';
import { subjectIcon } from '../../lib/subjectIcon';
import { formatLongDate, todayLocal } from '../../lib/dates';
import { capitalizeFirst } from '../../lib/text';
import { pickData, useAppStore } from '../../store/useAppStore';
import { countdown, DEADLINE_TYPE_LABELS } from '../deadlines/deadlines';
import { RevisionRow } from '../revisions/RevisionRow';
import { COMPOSITION_LEAD_DAYS, EXAM_COUNT, planningPrograms } from '../revisions/revisions';

const countdownTones = { neutral: 'neutral', primary: 'primary', success: 'success', warning: 'warning', danger: 'danger' } as const;

/**
 * Planning (P2-M17): the next two DS, and the week of compositions from about five weeks before, each with what is
 * left to revise. No time, no session, no generation:
 * revising means checking fiches (or chapters).
 */
export function PlanningPage() {
  const data = useAppStore(useShallow(pickData));
  const setReviewed = useAppStore((s) => s.setReviewed);
  const today = todayLocal();
  const subjectById = new Map(data.subjects.map((s) => [s.id, s]));
  const exams = planningPrograms(data, today);

  return (
    <>
      <PageHeader
        title="Planning"
        subtitle={`Les ${EXAM_COUNT} prochains DS, et la semaine de composition dès ${COMPOSITION_LEAD_DAYS / 7} semaines avant, avec les fiches à réviser pour chacun. Coche une fiche quand tu l’as révisée.`}
      />

      {exams.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Pas de DS à venir"
          text="Ajoute un DS, une composition ou un bac blanc, puis choisis son programme : les fiches à réviser s’affichent ici."
          action={
            <Link to="/echeances" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary hover:underline">
              <CalendarClock size={16} aria-hidden="true" /> Ajouter une échéance
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {exams.map(({ deadline, unit, units, needsProgram }) => {
            const subject = subjectById.get(deadline.subjectId);
            const remaining = countdown(deadline.date, today);
            const SubjectIcon = subjectIcon(subject?.name);
            const done = units.filter((u) => u.reviewedToday).length;
            return (
              <Card key={deadline.id} flush tone={deadline.type === 'composition' ? 'accent' : 'default'} aria-labelledby={`exam-${deadline.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 border-b border-border px-4 py-3.5 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <h2 id={`exam-${deadline.id}`} className="flex items-center gap-2 text-heading text-brand">
                      <SubjectIcon size={16} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden="true" />
                      <span className="break-words">{deadline.title}</span>
                    </h2>
                    <p className="mt-1 text-caption text-muted">
                      {subject?.name ?? 'Matière inconnue'} · {capitalizeFirst(formatLongDate(deadline.date))}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone="neutral">{DEADLINE_TYPE_LABELS[deadline.type]}</Badge>
                    <Badge tone={countdownTones[remaining.tone]}>{remaining.label}</Badge>
                  </div>
                </div>

                <div className="border-b border-border px-4 py-3 sm:px-5">
                  <h3 className="mb-1 text-sm font-medium text-text">Thèmes</h3>
                  <DeadlineTopics deadline={deadline} />
                </div>
                {needsProgram ? (
                  <div className="flex flex-col items-start gap-2 px-4 py-4 text-sm text-muted sm:px-5">
                    <p className="font-medium text-text">Chapitres à préciser</p>
                    <p>Tu peux aussi relier ce DS à tes chapitres ou tes fiches pour les cocher ici.</p>
                    <Link to="/echeances" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary hover:underline">
                      <Pencil size={14} aria-hidden="true" /> Préciser le programme
                    </Link>
                  </div>
                ) : (
                  <>
                    <p className="border-b border-border px-4 py-2 text-caption tabular-nums text-muted sm:px-5">
                      {units.length} {unit}
                      {units.length > 1 ? 's' : ''} au programme · {done} cochée{done > 1 ? 's' : ''} aujourd’hui
                    </p>
                    <ul className="divide-y divide-border">
                      {units.map((u) => (
                        <RevisionRow
                          key={`${u.kind}:${u.id}`}
                          unit={u}
                          subject={subjectById.get(u.subjectId)}
                          onToggle={(reviewed) => setReviewed(u.kind, u.id, reviewed)}
                        />
                      ))}
                    </ul>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
