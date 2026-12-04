import { Link, useParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { ArrowLeft, CalendarClock } from 'lucide-react';
import { Badge } from '../../ui/Badge';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { PageHeader } from '../../ui/PageHeader';
import { formatLongDate, todayLocal } from '../../lib/dates';
import { capitalizeFirst } from '../../lib/text';
import { pickData, useAppStore } from '../../store/useAppStore';
import { examProgram } from '../revisions/revisions';
import { RevisionRow } from '../revisions/RevisionRow';
import { DeadlineNotes } from './DeadlineNotes';
import { DeadlineTopics } from './DeadlineTopics';
import { countdown, DEADLINE_TYPE_LABELS, formatTimeAndDuration } from './deadlines';

const back = (
  <Link to="/echeances" className="inline-flex items-center gap-1 text-muted hover:text-text">
    <ArrowLeft size={14} aria-hidden="true" /> Échéances
  </Link>
);

/** One DS: its themes to revise (typed freely, checked when revised) and the chapters or fiches of its program. */
export function DeadlinePage() {
  const { deadlineId } = useParams();
  const data = useAppStore(useShallow(pickData));
  const setReviewed = useAppStore((s) => s.setReviewed);
  const deadline = data.deadlines.find((d) => d.id === deadlineId);
  const today = todayLocal();

  if (!deadline) {
    return (
      <>
        <PageHeader title="Échéance introuvable" back={back} />
        <EmptyState icon={CalendarClock} title="Cette échéance n’existe pas ou a été supprimée." />
      </>
    );
  }

  const subject = data.subjects.find((s) => s.id === deadline.subjectId);
  const subjectById = new Map(data.subjects.map((s) => [s.id, s]));
  const remaining = countdown(deadline.date, today);
  const timing = formatTimeAndDuration(deadline);
  const program = examProgram(deadline, data, today);

  return (
    <>
      <PageHeader
        title={deadline.title}
        back={back}
        subtitle={[subject?.name ?? 'Matière inconnue', capitalizeFirst(formatLongDate(deadline.date)), timing].filter(Boolean).join(' · ')}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="neutral">{DEADLINE_TYPE_LABELS[deadline.type]}</Badge>
            <Badge tone={remaining.days >= 0 && remaining.days <= 3 ? 'warning' : 'neutral'}>{remaining.label}</Badge>
          </div>
        }
      />

      <div className="flex max-w-2xl flex-col gap-5">
        <Card aria-labelledby="topics-title">
          <h2 id="topics-title" className="text-heading text-brand">
            Thèmes à réviser
          </h2>
          <p className="mb-3 mt-0.5 text-caption text-muted">Note ce qui tombe, puis coche au fur et à mesure, fiches faites ou non.</p>
          <DeadlineTopics deadline={deadline} />
        </Card>

        <Card aria-labelledby="notes-title">
          <h2 id="notes-title" className="text-heading text-brand">
            Consignes
          </h2>
          <p className="mb-3 mt-0.5 text-caption text-muted">Ce que le prof attend : format, longueur, ce qu’il faut savoir.</p>
          <DeadlineNotes deadline={deadline} />
        </Card>

        {!program.needsProgram && (
          <Card flush aria-labelledby="program-title">
            <h2 id="program-title" className="px-5 pb-2 pt-5 text-heading text-brand sm:px-6">
              {program.unit === 'chapitre' ? 'Chapitres au programme' : 'Fiches au programme'}
            </h2>
            <ul className="divide-y divide-border border-t border-border">
              {program.units.map((u) => (
                <RevisionRow
                  key={`${u.kind}:${u.id}`}
                  unit={u}
                  subject={subjectById.get(u.subjectId)}
                  onToggle={(reviewed) => setReviewed(u.kind, u.id, reviewed)}
                />
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
