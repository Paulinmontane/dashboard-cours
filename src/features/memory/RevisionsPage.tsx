import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { BookOpen, ChevronDown, Trash2 } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Field } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { ProgressBar } from '../../ui/ProgressBar';
import { Segmented } from '../../ui/Segmented';
import { inputClass } from '../../ui/styles';
import { addDays, daysBetween, formatLongDate, formatShortDate, todayLocal } from '../../lib/dates';
import { newId } from '../../lib/ids';
import { REVIEW_FEELS, REVIEW_KINDS, type Chapter, type Deadline, type ReviewFeel, type ReviewKind, type Subject } from '../../lib/schemas';
import { subjectIcon } from '../../lib/subjectIcon';
import { useAppStore } from '../../store/useAppStore';
import { chapterLabel, createChapter, nextChapterNumber, sortChapters } from '../chapters/chapters';
import { countdown } from '../deadlines/deadlines';
import { countLabel } from '../revisions/revisions';
import { FEEL_LABELS, KIND_LABELS, reviewHistory, withFicheDate, withLoggedReview, withoutReviewOn } from './journal';
import { CHAPTER_STATUS_LABELS, chapterMemory, percent, subjectMemory, type ChapterMemory } from './memory';
import { MEMORY_PARAMS } from './memoryParams';
import { ReviewQuick } from './ReviewQuick';

type Mode = 'revision' | 'fiche';
const NEW_CHAPTER = '__nouveau__';
/** « À apprendre » lists the chapters of the DS of the next three weeks never studied. */
const TO_LEARN_DAYS = 21;
const DUE_SHOWN = 8;

function dayWord(date: string, today: string): string {
  if (date === today) return 'aujourd’hui';
  if (date === addDays(today, 1)) return 'demain';
  return `le ${formatShortDate(date)}`;
}

/** One line about the memory of a chapter: today, at the DS, next revision. */
function MemoryLine({ memory, name, today }: { memory: ChapterMemory; name: string; today: string }) {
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

function ChapterJournal({ chapter, today }: { chapter: Chapter; today: string }) {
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

function ChapterRow({ chapter, memory, today, context }: { chapter: Chapter; memory: ChapterMemory; today: string; context?: string }) {
  const upsertChapter = useAppStore((s) => s.upsertChapter);
  const [open, setOpen] = useState(false);
  const name = chapterLabel(chapter);
  const reviews = memory.state?.reviews ?? 0;
  const status =
    memory.status === 'fiche_faite' && chapter.ficheDate
      ? `Fiche faite le ${formatShortDate(chapter.ficheDate)}`
      : memory.status === 'en_revision'
        ? `En révision · ${countLabel(reviews, false)}`
        : CHAPTER_STATUS_LABELS[memory.status];
  return (
    <li className="px-5 py-3.5 sm:px-6" aria-label={name}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="inline-flex max-w-full items-center gap-1.5 text-left text-sm font-medium text-text"
          >
            <span className="truncate">{name}</span>
            <ChevronDown size={14} aria-hidden="true" className={`shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
          </button>
          <p className="text-caption text-muted">
            {context ? `${context} · ` : ''}
            {status}
          </p>
          <MemoryLine memory={memory} name={name} today={today} />
        </div>
        <ReviewQuick name={name} today={today} onLog={(entry) => upsertChapter(withLoggedReview(chapter, entry))} />
      </div>
      {open && <ChapterJournal chapter={chapter} today={today} />}
    </li>
  );
}

function EntryCard({ subjects, chapters, deadlines, today }: { subjects: Subject[]; chapters: Chapter[]; deadlines: Deadline[]; today: string }) {
  const upsertChapter = useAppStore((s) => s.upsertChapter);
  const [mode, setMode] = useState<Mode>('revision');
  const [subjectId, setSubjectId] = useState<string | undefined>(() => subjects.find((s) => chapters.some((c) => c.subjectId === s.id))?.id ?? subjects[0]?.id);
  const ofSubject = sortChapters(chapters.filter((c) => c.subjectId === subjectId));
  const [choice, setChoice] = useState<string>('');
  const chapterChoice = choice && (choice === NEW_CHAPTER || ofSubject.some((c) => c.id === choice)) ? choice : (ofSubject[0]?.id ?? NEW_CHAPTER);
  const [number, setNumber] = useState('');
  const [title, setTitle] = useState('');
  const [feel, setFeel] = useState<ReviewFeel>();
  const [kind, setKind] = useState<ReviewKind>();
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<string>();

  function submit(event: FormEvent) {
    event.preventDefault();
    setDone(undefined);
    if (!subjectId) return setError('Choisis une matière.');
    if (!date || date > today) return setError('Choisis un jour passé ou aujourd’hui.');
    let chapter: Chapter | undefined;
    if (chapterChoice === NEW_CHAPTER) {
      const n = number.trim() === '' ? undefined : Number(number);
      if (n !== undefined && (!Number.isInteger(n) || n < 0 || n > 99)) return setError('Le numéro du chapitre va de 0 à 99.');
      // Chapter 10 already exists in this subject: it is the same one, never a duplicate.
      chapter = n !== undefined ? ofSubject.find((c) => c.number === n) : undefined;
      if (!chapter) {
        if (!title.trim()) return setError('Donne un titre au chapitre.');
        chapter = createChapter({ id: newId(title.trim()), subjectId, title: title.trim(), number: n });
      }
    } else {
      chapter = ofSubject.find((c) => c.id === chapterChoice);
    }
    if (!chapter) return setError('Choisis un chapitre.');
    if (mode === 'revision' && !feel) return setError('Comment ça s’est passé ? Choisis facile, moyen ou dur.');
    const next = mode === 'fiche' ? withFicheDate(chapter, date) : withLoggedReview(chapter, { date, feel: feel!, ...(kind ? { kind } : {}) });
    upsertChapter(next);
    const memory = chapterMemory(next, deadlines, today);
    const what = mode === 'fiche' ? `fiche faite ${dayWord(date, today)}` : `révision ${FEEL_LABELS[feel!].toLowerCase()} ${dayWord(date, today)}`;
    const after =
      memory.today !== null && memory.nextReview
        ? ` Mémoire estimée : ${percent(memory.today)} %, à revoir ${dayWord(memory.nextReview, today)}.`
        : '';
    setDone(`${chapterLabel(next)} : ${what}.${after}`);
    setError(undefined);
    setChoice(next.id);
    setNumber('');
    setTitle('');
    setFeel(undefined);
    setKind(undefined);
  }

  if (subjects.length === 0) {
    return (
      <Card className="mb-5">
        <EmptyState
          icon={BookOpen}
          title="Crée d’abord tes matières"
          text="Les révisions se notent par matière et par chapitre."
          action={
            <Link to="/matieres" className="text-sm font-medium text-text underline decoration-border-strong underline-offset-4">
              Aller aux matières
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <Card className="mb-5" aria-labelledby="entry-title">
      <form onSubmit={submit} noValidate>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="entry-title" className="text-heading text-brand">
            Noter
          </h2>
          <Segmented
            label="Ce que tu notes"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setError(undefined);
            }}
            options={[
              { value: 'revision', label: 'J’ai révisé' },
              { value: 'fiche', label: 'Fiche faite' },
            ]}
          />
        </div>

        <div role="group" aria-label="Matière" className="-mx-1 mt-5 flex flex-wrap gap-1.5">
          {subjects.map((subject) => {
            const Icon = subjectIcon(subject.name);
            const active = subject.id === subjectId;
            return (
              <button
                key={subject.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSubjectId(subject.id);
                  setChoice('');
                  setError(undefined);
                }}
                className={`fx-press inline-flex min-h-10 items-center gap-1.5 rounded-pill border px-3 text-sm ${
                  active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface text-text hover:border-border-strong'
                }`}
              >
                <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                {subject.name}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <Field label="Chapitre" htmlFor="entry-chapter">
            <select id="entry-chapter" className={inputClass} value={chapterChoice} onChange={(e) => setChoice(e.target.value)}>
              {ofSubject.map((c) => (
                <option key={c.id} value={c.id}>
                  {chapterLabel(c)}
                </option>
              ))}
              <option value={NEW_CHAPTER}>+ Nouveau chapitre</option>
            </select>
          </Field>
          <Field label="Jour" htmlFor="entry-date">
            <input id="entry-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={`${inputClass} sm:w-44`} />
          </Field>
        </div>
        <div className="mt-2 flex gap-1.5">
          {[0, 1, 2].map((back) => {
            const day = addDays(today, -back);
            return (
              <button
                key={back}
                type="button"
                aria-pressed={date === day}
                onClick={() => setDate(day)}
                className={`min-h-9 rounded-pill px-3 text-caption font-medium ${date === day ? 'bg-surface-sunken text-text' : 'text-muted hover:text-text'}`}
              >
                {back === 0 ? 'Aujourd’hui' : back === 1 ? 'Hier' : 'Avant-hier'}
              </button>
            );
          })}
        </div>

        {chapterChoice === NEW_CHAPTER && (
          <div className="mt-3 grid grid-cols-[5.5rem_1fr] gap-3">
            <Field label="N°" htmlFor="entry-number">
              <input
                id="entry-number"
                inputMode="numeric"
                value={number}
                placeholder={String(nextChapterNumber(chapters, subjectId ?? ''))}
                onChange={(e) => setNumber(e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
                className={inputClass}
              />
            </Field>
            <Field label="Titre du chapitre" htmlFor="entry-title-input">
              <input id="entry-title-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Suites numériques" className={inputClass} />
            </Field>
          </div>
        )}

        {mode === 'revision' && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-sm font-medium text-text" id="feel-label">
                Ressenti
              </p>
              <div role="group" aria-labelledby="feel-label" className="grid grid-cols-3 gap-1.5">
                {REVIEW_FEELS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={feel === f}
                    onClick={() => setFeel(f)}
                    className={`fx-press min-h-12 rounded-control border text-sm font-medium ${
                      feel === f ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface text-text hover:border-border-strong'
                    }`}
                  >
                    {FEEL_LABELS[f]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-sm font-medium text-text" id="kind-label">
                Type <span className="font-normal text-muted">(facultatif)</span>
              </p>
              <div role="group" aria-labelledby="kind-label" className="grid grid-cols-3 gap-1.5">
                {REVIEW_KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={kind === k}
                    onClick={() => setKind(kind === k ? undefined : k)}
                    className={`fx-press min-h-12 rounded-control border text-sm ${
                      kind === k ? 'border-primary bg-surface-sunken font-medium text-text' : 'border-border bg-surface text-muted hover:text-text'
                    }`}
                  >
                    {KIND_LABELS[k]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button type="submit" className="min-h-11 px-6">
            Enregistrer
          </Button>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {done && !error && (
            <p role="status" className="text-sm text-text">
              {done}
            </p>
          )}
        </div>
      </form>
    </Card>
  );
}

function SubjectSection({ subject, chapters, deadlines, today }: { subject: Subject; chapters: Chapter[]; deadlines: Deadline[]; today: string }) {
  const Icon = subjectIcon(subject.name);
  const memory = subjectMemory(chapters, today);
  return (
    <Card flush aria-labelledby={`subject-${subject.id}`}>
      <div className="flex items-center gap-3 border-b border-border/70 px-5 py-4 sm:px-6">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-text" aria-hidden="true">
          <Icon size={17} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`subject-${subject.id}`} className="text-heading text-brand">
            {subject.name}
          </h2>
          <p className="text-caption tabular-nums text-muted">
            {memory.studied} chapitre{memory.studied > 1 ? 's' : ''} étudié{memory.studied > 1 ? 's' : ''} sur {memory.total}
          </p>
        </div>
        {memory.average !== null && (
          <span className={`text-title tabular-nums ${memory.average < MEMORY_PARAMS.weakBelow ? 'text-warning' : 'text-text'}`} aria-label={`Mémoire moyenne : ${percent(memory.average)} %`}>
            {percent(memory.average)}
            <span className="text-sm text-muted"> %</span>
          </span>
        )}
      </div>
      <ul className="divide-y divide-border/70">
        {sortChapters(chapters).map((chapter) => (
          <ChapterRow key={chapter.id} chapter={chapter} memory={chapterMemory(chapter, deadlines, today)} today={today} />
        ))}
      </ul>
    </Card>
  );
}

/**
 * « Révisions » (V3): the space where Paulin notes, by hand, the fiches he made and the chapters he revised,
 * the same on the phone and the computer. Each chapter shows its estimated memory today, at the next DS and
 * the next advised revision.
 */
export function RevisionsPage() {
  const { subjects, chapters, deadlines } = useAppStore(useShallow((s) => ({ subjects: s.subjects, chapters: s.chapters, deadlines: s.deadlines })));
  const [filter, setFilter] = useState<string>('toutes');
  const today = todayLocal();

  const memories = chapters.map((chapter) => ({ chapter, memory: chapterMemory(chapter, deadlines, today) }));
  const due = memories
    .filter(({ memory }) => memory.nextReview !== null && memory.nextReview <= today)
    .sort((a, b) => (a.memory.today ?? 0) - (b.memory.today ?? 0));
  const toLearn = memories
    .filter(({ memory }) => memory.today === null && memory.exam && daysBetween(today, memory.exam.date) <= TO_LEARN_DAYS)
    .sort((a, b) => a.memory.exam!.date.localeCompare(b.memory.exam!.date));
  const soonest = memories
    .filter(({ memory }) => memory.nextReview !== null && memory.nextReview > today)
    .sort((a, b) => a.memory.nextReview!.localeCompare(b.memory.nextReview!))[0];
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const withChapters = subjects.filter((s) => chapters.some((c) => c.subjectId === s.id));
  const shownSubjects = filter === 'toutes' ? withChapters : withChapters.filter((s) => s.id === filter);

  return (
    <>
      <PageHeader title="Révisions" subtitle="Note tes fiches et tes révisions : le site estime ce qu’il te reste en mémoire, chapitre par chapitre." />

      <EntryCard subjects={subjects} chapters={chapters} deadlines={deadlines} today={today} />

      {chapters.length > 0 && (
        <Card flush className="mb-5" aria-labelledby="due-title">
          <div className="px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
            <h2 id="due-title" className="text-heading text-brand">
              À revoir
            </h2>
            <p className="mt-0.5 text-caption text-muted">
              {due.length + toLearn.length === 0
                ? soonest
                  ? `Rien pour aujourd’hui. Prochaine révision conseillée : ${chapterLabel(soonest.chapter)}, ${dayWord(soonest.memory.nextReview!, today)}.`
                  : 'Rien pour aujourd’hui.'
                : 'Quand la mémoire estimée descend à 80 %, ou au plus tard la veille du DS.'}
            </p>
          </div>
          {due.length + toLearn.length > 0 && (
            <ul className="divide-y divide-border/70 border-t border-border/70">
              {[...due, ...toLearn].slice(0, DUE_SHOWN).map(({ chapter, memory }) => (
                <ChapterRow key={chapter.id} chapter={chapter} memory={memory} today={today} context={subjectById.get(chapter.subjectId)?.name} />
              ))}
            </ul>
          )}
        </Card>
      )}

      {withChapters.length > 1 && (
        <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Matière affichée">
          {[{ id: 'toutes', name: 'Toutes' }, ...withChapters].map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={filter === s.id}
              onClick={() => setFilter(s.id)}
              className={`min-h-10 shrink-0 rounded-pill px-3.5 text-sm ${filter === s.id ? 'bg-primary font-medium text-primary-foreground' : 'bg-surface-sunken text-muted hover:text-text'}`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {chapters.length === 0 ? (
        subjects.length > 0 && (
          <Card>
            <EmptyState icon={BookOpen} title="Aucun chapitre pour l’instant" text="Note ta première fiche ou ta première révision ci-dessus : le chapitre se crée tout seul." />
          </Card>
        )
      ) : (
        <div className="flex flex-col gap-5">
          {shownSubjects.map((subject) => (
            <SubjectSection key={subject.id} subject={subject} chapters={chapters.filter((c) => c.subjectId === subject.id)} deadlines={deadlines} today={today} />
          ))}
        </div>
      )}

      <details className="mt-6 text-caption text-muted">
        <summary className="cursor-pointer select-none font-medium text-text">Comment la mémoire est estimée</summary>
        <p className="mt-2 max-w-2xl leading-relaxed">
          Mémoire = 0,9<sup>t ÷ S</sup>, où t est le nombre de jours depuis ta dernière révision : 90 % quand t = S. S vaut 3 jours à la première
          étude (ou au jour de la fiche, affiché « estimation »), puis il est multiplié à chaque révision par 1,3 si c’était dur, 2,2 si c’était
          moyen et 3 si c’était facile. C’est une estimation qui s’ajuste à tes ressentis, pas une mesure exacte. Un jour coché avant ce journal
          compte comme « moyen ».
        </p>
      </details>
    </>
  );
}
