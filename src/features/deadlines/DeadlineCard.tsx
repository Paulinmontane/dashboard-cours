import { Link } from 'react-router';
import { ListChecks, Pencil, Trash2 } from 'lucide-react';
import { AnimatedNumber } from '../../ui/AnimatedNumber';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { ProgressBar } from '../../ui/ProgressBar';
import { subjectIcon } from '../../lib/subjectIcon';
import { formatLongDate } from '../../lib/dates';
import type { Chapter, Deadline, Fiche, Subject } from '../../lib/schemas';
import { deadlineReadiness } from '../../lib/stats';
import { countdown, DEADLINE_TYPE_LABELS, describeScope, formatTimeAndDuration, WEIGHT_LABELS } from './deadlines';
import { topicSummary } from './topics';

// The countdown is written in ink; a state color only when the date is close (soon, very soon).
const countdownStyles = {
  neutral: 'text-muted',
  primary: 'text-text',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
} as const;

type Props = {
  deadline: Deadline;
  subject?: Subject;
  fiches: Fiche[];
  chapters?: Chapter[];
  today: string;
  onEdit: () => void;
  onDelete: () => void;
};

/** Countdown: « J- » and a big number, or « Demain », « Aujourd'hui », « Passée ». */
function CountdownTile({ date, today }: { date: string; today: string }) {
  const remaining = countdown(date, today);
  return (
    <div
      className={`flex w-16 shrink-0 flex-col items-center justify-center sm:w-20 ${countdownStyles[remaining.tone]}`}
      aria-hidden="true"
    >
      {remaining.days >= 2 ? (
        <div className="flex flex-col items-center leading-none">
          <span className="text-caption font-medium">J-</span>
          <span className="mt-1 text-title font-semibold tabular-nums">
            <AnimatedNumber value={remaining.days} />
          </span>
        </div>
      ) : (
        <span className="px-1 text-center text-sm font-semibold leading-tight">{remaining.label}</span>
      )}
    </div>
  );
}

export function DeadlineCard({ deadline, subject, fiches, chapters = [], today, onEdit, onDelete }: Props) {
  const remaining = countdown(deadline.date, today);
  const timing = formatTimeAndDuration(deadline);
  const past = remaining.days < 0;
  const readiness = deadlineReadiness(deadline, fiches, chapters);
  const byChapters = readiness.unit === 'chapitre';
  const SubjectIcon = subjectIcon(subject?.name);

  return (
    <article
      className={`surface-card fx-press flex gap-4 rounded-card border p-4 sm:p-5 ${
        deadline.type === 'composition'
          ? 'border-accent-strong/30 bg-accent/60 hover:border-accent-strong/50'
          : 'border-border hover:border-border-strong/50'
      } ${past ? 'opacity-70' : ''}`}
      aria-label={`${deadline.title}, ${remaining.label}`}
    >
      <CountdownTile date={deadline.date} today={today} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-heading text-brand">{deadline.title}</h3>
          <Badge tone="neutral">{DEADLINE_TYPE_LABELS[deadline.type]}</Badge>
          {deadline.weight === 3 && <Badge tone="primary">{WEIGHT_LABELS[3]}</Badge>}
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
          <SubjectIcon size={16} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden="true" />
          {subject ? (
            <Link to={`/matieres/${subject.id}`} className="font-medium text-text underline decoration-border-strong/50 underline-offset-4 hover:decoration-text">
              {subject.name}
            </Link>
          ) : (
            'Matière inconnue'
          )}
          <span aria-hidden="true">·</span>
          {formatLongDate(deadline.date)}
          {timing && ` · ${timing}`}
        </p>
        <p className="mt-1 text-caption text-muted">
          {byChapters ? 'Programme' : 'Périmètre'} : {describeScope(deadline, fiches, chapters)}
        </p>
        {readiness.total > 0 && (
          <div className="mt-3 flex max-w-sm items-center gap-3">
            <ProgressBar
              className="h-1.5 flex-1"
              value={readiness.ratio}
              tone={readiness.ratio === 1 ? 'success' : 'primary'}
              label={`Préparation de ${deadline.title}`}
              delay={0.3}
            />
            <span className="shrink-0 text-caption font-medium tabular-nums text-muted">
              {readiness.mastered}/{readiness.total} {byChapters ? 'maîtrisé' : 'maîtrisée'}
              {readiness.mastered > 1 ? 's' : ''}
            </span>
          </div>
        )}
        <Link
          to={`/echeances/${deadline.id}`}
          className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-text underline decoration-border-strong underline-offset-4"
        >
          <ListChecks size={15} aria-hidden="true" />
          {topicSummary(deadline) ?? (past ? 'Thèmes' : 'Noter les thèmes à réviser')}
        </Link>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-start gap-1">
        <Button variant="ghost" className="px-2 py-2" onClick={onEdit} aria-label={`Modifier ${deadline.title}`}>
          <Pencil size={16} aria-hidden="true" />
        </Button>
        <Button variant="ghost" className="px-2 py-2" onClick={onDelete} aria-label={`Supprimer ${deadline.title}`}>
          <Trash2 size={16} aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}
