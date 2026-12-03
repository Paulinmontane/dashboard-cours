import { Link } from 'react-router';
import { BookOpen } from 'lucide-react';
import { Badge } from '../../ui/Badge';
import { subjectIcon } from '../../lib/subjectIcon';
import { REVIEW_FEELS, type Chapter, type Deadline, type Subject } from '../../lib/schemas';
import { useAppStore } from '../../store/useAppStore';
import { chapterLevelById, levelBadge } from '../mastery/mastery';
import { STATUS_LABELS, STATUS_TONES } from '../fiches/fiches';
import { todayLocal } from '../../lib/dates';
import { FEEL_LABELS, withLoggedReview } from '../memory/journal';
import { chapterMemory, percent } from '../memory/memory';
import { MEMORY_PARAMS } from '../memory/memoryParams';
import { countLabel, type RevisionUnit } from './revisions';

type Props = {
  unit: RevisionUnit;
  subject?: Subject;
  /** Small line under the title, e.g. « pour « DS 2 » · J-3 ». */
  context?: string;
  onToggle: (reviewed: boolean) => void;
};

/** A fiche or a chapter to check as revised today: no time, no pass, only « révisée N fois ». */
export function RevisionRow({ unit, subject, context, onToggle }: Props) {
  const SubjectIcon = subjectIcon(subject?.name);
  // Level of mastery (P2-M19), next to the status; the sorting still follows the status.
  const level = useAppStore((s) => (unit.kind === 'chapter' ? chapterLevelById(unit.id, s) : undefined));
  return (
    <li className={`flex items-start gap-3 px-4 py-3 text-sm transition-colors hover:bg-surface-sunken sm:px-5 ${unit.reviewedToday ? 'bg-surface-sunken/50' : ''}`}>
      {/* The padding gives the small checkbox a touch target of about 44 px. */}
      <label className="-m-3.5 flex cursor-pointer items-center p-3.5">
        <input
          type="checkbox"
          className="h-[1.05rem] w-[1.05rem] cursor-pointer accent-primary"
          checked={unit.reviewedToday}
          onChange={(e) => onToggle(e.target.checked)}
          aria-label={`${unit.title} : ${unit.kind === 'fiche' ? 'révisée' : 'révisé'} aujourd’hui`}
        />
      </label>
      <div className="min-w-0 flex-1">
        <p className={unit.reviewedToday ? 'text-muted line-through' : ''}>
          <Link to={unit.href} className="inline-flex items-center gap-1.5 font-medium hover:underline">
            {unit.kind === 'chapter' && <BookOpen size={14} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden="true" />}
            <span className="break-words">{unit.title}</span>
          </Link>
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted">
          {subject && (
            <span className="inline-flex items-center gap-1.5">
              <SubjectIcon size={14} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
              {subject.name}
            </span>
          )}
          <Badge tone={STATUS_TONES[unit.status]}>{STATUS_LABELS[unit.status]}</Badge>
          {level !== undefined && <Badge tone="primary">{levelBadge(level)}</Badge>}
          <span>{countLabel(unit.count, unit.kind === 'fiche')}</span>
        </p>
        {context && <p className="mt-0.5 text-caption text-muted">{context}</p>}
        {unit.kind === 'chapter' && <ChapterMemoryLine chapterId={unit.id} reviewedToday={unit.reviewedToday} title={unit.title} />}
      </div>
    </li>
  );
}

const NO_DEADLINES: Deadline[] = [];

/**
 * Under a chapter (V3): its estimated memory and, once checked today, how the revision felt in one tap
 * (a day checked without a feeling counts as « moyen »).
 */
function ChapterMemoryLine({ chapterId, reviewedToday, title }: { chapterId: string; reviewedToday: boolean; title: string }) {
  const chapter: Chapter | undefined = useAppStore((s) => s.chapters.find((c) => c.id === chapterId));
  const deadlines = useAppStore((s) => s.deadlines ?? NO_DEADLINES);
  const upsertChapter = useAppStore((s) => s.upsertChapter);
  if (!chapter) return null;
  const today = todayLocal();
  const memory = chapterMemory(chapter, deadlines, today);
  const noted = chapter.reviewLog?.find((e) => e.date === today)?.feel;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-caption tabular-nums">
      {memory.today !== null && !reviewedToday && (
        <span className={memory.today < MEMORY_PARAMS.weakBelow ? 'text-warning' : 'text-muted'}>
          mémoire {percent(memory.today)} %{memory.atExam !== null ? ` · ${percent(memory.atExam)} % au DS` : ''}
        </span>
      )}
      {memory.today === null && !reviewedToday && <span className="text-muted">à apprendre</span>}
      {reviewedToday && (
        <span role="group" aria-label={`Ressenti : ${title}`} className="inline-flex items-center gap-1">
          <span className="mr-1 text-muted">Ressenti</span>
          {REVIEW_FEELS.map((feel) => (
            <button
              key={feel}
              type="button"
              aria-pressed={noted === feel}
              onClick={() => upsertChapter(withLoggedReview(chapter, { date: today, feel }))}
              className={`min-h-8 rounded-pill border px-2.5 ${noted === feel ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface text-text hover:border-border-strong'}`}
            >
              {FEEL_LABELS[feel]}
            </button>
          ))}
        </span>
      )}
    </div>
  );
}
