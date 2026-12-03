import { Link } from 'react-router';
import { Trash2 } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { ProgressBar } from '../../ui/ProgressBar';
import { inputClass } from '../../ui/styles';
import { formatLongDate, formatShortDate, todayLocal } from '../../lib/dates';
import type { Chapter } from '../../lib/schemas';
import { useAppStore } from '../../store/useAppStore';
import { chapterLabel } from '../chapters/chapters';
import { countdown } from '../deadlines/deadlines';
import { FEEL_LABELS, KIND_LABELS, reviewHistory, withFicheDate, withLoggedReview, withoutReviewOn } from './journal';
import { CHAPTER_STATUS_LABELS, chapterMemory, dayWord, percent, type ChapterMemory } from './memory';
import { MEMORY_PARAMS } from './memoryParams';
import { ReviewQuick } from './ReviewQuick';

// Pieces shared by the « Révisions » page and the page of a chapter (V3): the memory line and the journal.

/** One line about the memory of a chapter: today, at the DS, next revision. */
export function MemoryLine({ memory, name, today }: { memory: ChapterMemory; name: string; today: string }) {
  if (memory.today === null) {
    return memory.exam ? (
      <p className="mt-1 text-caption text-warning">
        À apprendre pour « {memory.exam.title} » · {countdown(memory.exam.date, today).label}
      </p>
    ) : null;
  }
  const value = percent(memory.today);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption tabular-nums">
      <span className="flex items-center gap-2">
        <ProgressBar className="h-1 w-20 sm:w-28" value={memory.today} tone={memory.today < MEMORY_PARAMS.weakBelow ? 'warning' : 'primary'} label={`Mémoire de ${name}`} />
        <span className={memory.today < MEMORY_PARAMS.weakBelow ? 'font-medium text-warning' : 'font-medium text-text'}>{value} %</span>
      </span>
      {memory.exam && memory.atExam !== null && (
        <span className="text-muted">
          au DS ({countdown(memory.exam.date, today).label}) : <span className="text-text">{percent(memory.atExam)} %</span>
        </span>
      )}
      {memory.nextReview && (
        <span className={memory.overdue ? 'text-warning' : 'text-muted'}>
          à revoir {dayWord(memory.nextReview, today)}
          {memory.overdue ? ' (en retard)' : ''}
        </span>
      )}
      {memory.state?.estimate && <span className="text-muted">· estimation</span>}
    </div>
  );
}

export function ChapterJournal({ chapter, today }: { chapter: Chapter; today: string }) {
  const upsertChapter = useAppStore((s) => s.upsertChapter);
  const history = reviewHistory(chapter);
  return (
    <div className="mt-3 rounded-control bg-surface-sunken/60 p-3 text-sm">
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Fiche faite le" htmlFor={`fiche-${chapter.id}`} className="w-44">
          <input
            id={`fiche-${chapter.id}`}
            type="date"
            max={today}
            value={chapter.ficheDate ?? ''}
            onChange={(e) => upsertChapter(withFicheDate(chapter, e.target.value || undefined))}
            className={inputClass}
          />
        </Field>
        <Link to={`/chapitres/${chapter.id}`} className="mb-2.5 ml-auto text-caption font-medium text-text underline decoration-border-strong underline-offset-4">
          Ouvrir le chapitre
        </Link>
      </div>
      {history.length === 0 ? (
        <p className="mt-3 text-caption text-muted">Aucune révision notée.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border/70" aria-label={`Révisions de ${chapterLabel(chapter)}`}>
          {history.map((entry) => (
            <li key={entry.date} className="flex items-center gap-3 py-1.5">
              <span className="min-w-0 flex-1 tabular-nums">
                {formatLongDate(entry.date)}
                <span className="text-muted">
                  {' · '}
                  {entry.noted ? FEEL_LABELS[entry.feel] : 'ressenti non noté'}
                  {entry.kind ? ` · ${KIND_LABELS[entry.kind]}` : ''}
                </span>
              </span>
              <Button
                variant="ghost"
                className="h-9 w-9 shrink-0 px-0"
                onClick={() => upsertChapter(withoutReviewOn(chapter, entry.date))}
                aria-label={`Supprimer la révision du ${formatLongDate(entry.date)}`}
              >
                <Trash2 size={15} aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * The memory of one chapter on its own page (V3): where it stands, « J'ai révisé » in one gesture, and its
 * journal (fiche date and revisions) right below.
 */
export function ChapterMemoryCard({ chapter }: { chapter: Chapter }) {
  const deadlines = useAppStore((s) => s.deadlines);
  const upsertChapter = useAppStore((s) => s.upsertChapter);
  const today = todayLocal();
  const memory = chapterMemory(chapter, deadlines, today);
  const name = chapterLabel(chapter);
  return (
    <Card className="mb-6" aria-labelledby="chapter-memory-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="chapter-memory-title" className="text-heading text-brand">
            Mémoire estimée
          </h2>
          <p className="mt-0.5 text-caption text-muted">
            {CHAPTER_STATUS_LABELS[memory.status]}
            {chapter.ficheDate ? ` · fiche faite le ${formatShortDate(chapter.ficheDate)}` : ''}
          </p>
        </div>
        {memory.today !== null && (
          <span className={`text-hero tabular-nums ${memory.today < MEMORY_PARAMS.weakBelow ? 'text-warning' : 'text-text'}`}>
            {percent(memory.today)}
            <span className="text-heading text-muted"> %</span>
          </span>
        )}
      </div>
      <MemoryLine memory={memory} name={name} today={today} />
      {memory.today === null && !memory.exam && <p className="mt-2 text-sm text-muted">Pas encore étudié : note ta fiche ou ta première révision.</p>}
      <ReviewQuick className="mt-4" name={name} today={today} onLog={(entry) => upsertChapter(withLoggedReview(chapter, entry))} />
      <ChapterJournal chapter={chapter} today={today} />
    </Card>
  );
}
