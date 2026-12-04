import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { ArrowRight, CalendarPlus, ListChecks } from 'lucide-react';
import { Card } from '../../ui/Card';
import { APP_NAME } from '../../ui/PageHeader';
import { ProgressBar } from '../../ui/ProgressBar';
import { daysBetween, formatLongDate, formatShortDate, todayLocal } from '../../lib/dates';
import type { Deadline, Subject } from '../../lib/schemas';
import { subjectIcon } from '../../lib/subjectIcon';
import { capitalizeFirst } from '../../lib/text';
import { pickData, useAppStore } from '../../store/useAppStore';
import { countdown, splitDeadlines } from '../../features/deadlines/deadlines';
import { topicProgress, topicSummary } from '../../features/deadlines/topics';
import { DeadlineTopics } from '../../features/deadlines/DeadlineTopics';
import { HomeworkCard } from '../../features/agenda/HomeworkCard';
import { bacCountdownLine } from '../../features/home/bacDates';
import { subjectMemories, weekDots, type DayDot } from '../../features/home/home';
import { percent } from '../../features/memory/memory';
import { MEMORY_PARAMS } from '../../features/memory/memoryParams';
import { RevisionRow } from '../../features/revisions/RevisionRow';
import { EXAM_TYPES, examProgram, nextExams, todayRevisions } from '../../features/revisions/revisions';
import { CoachCard } from '../../features/importer/CoachCard';
import { StudyWeekCard } from '../../features/study/StudyWeekCard';
import { TimerCard } from '../../features/study/TimerCard';
import { formatDuration } from '../../features/study/study';
import { EveScreen } from '../../features/veille/EveScreen';
import { eveOfExam, readEveHidden, readVeilleEnabled, writeEveHidden } from '../../features/veille/veille';
import { GREETING_TITLE_CLASS } from '../../features/welcome/WelcomeScreen';
import { greetingOfVisit, useWelcome } from '../../features/welcome/welcome';

const TITLE = 'Aujourd’hui';
/** « Aujourd’hui » shows 1 to 3 things to revise (Paulin's mock-up); the rest is in the Planning. */
const TODAY_SHOWN = 3;
/** « Prochains DS »: 3 to 4 lines. */
const NEXT_SHOWN = 4;
/** A DS without a program gets a gentle reminder in « Aujourd’hui » when it is less than 14 days away. */
const PROGRAM_REMINDER_DAYS = 14;
const SUBJECTS_SHOWN = 6;

const FIRST_STEPS: { to: string; label: string; text: string }[] = [
  { to: '/import', label: 'Importer', text: 'Importe tes données (fichier ou bloc préparé avec Claude), ou crée tes matières.' },
  { to: '/agenda?vue=semaine', label: 'Agenda', text: 'Renseigne ta semaine dans l’agenda : cours, sport, trajets.' },
  { to: '/echeances', label: 'Échéances', text: 'Ajoute tes DS, compositions et oraux.' },
  { to: '/planning', label: 'Planning', text: 'Ajoute tes fiches et le programme de tes DS : le Planning te montre quoi réviser.' },
];

function CardLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-muted hover:text-text">
      {children} <ArrowRight size={14} aria-hidden="true" />
    </Link>
  );
}

function CardHeader({ id, title, detail, link }: { id: string; title: string; detail?: ReactNode; link?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-heading text-brand">
          {title}
        </h2>
        {detail && <p className="mt-0.5 text-caption tabular-nums text-muted">{detail}</p>}
      </div>
      {link}
    </div>
  );
}

function FirstSteps() {
  return (
    <Card className="mb-5" aria-labelledby="first-steps-title">
      <h2 id="first-steps-title" className="text-heading text-brand">
        Premiers pas
      </h2>
      <p className="mt-1 text-sm text-muted">Quatre étapes pour que l’application te dise quoi réviser.</p>
      <ol className="mt-4 flex flex-col gap-3">
        {FIRST_STEPS.map((step, index) => (
          <li key={step.to} className="flex items-start gap-3 text-sm">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-caption font-semibold tabular-nums text-text"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <span className="flex-1 pt-1">
              {step.text}{' '}
              <Link to={step.to} className="inline-flex items-center gap-1 font-medium text-text underline decoration-border-strong underline-offset-4 hover:decoration-text">
                {step.label} <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Header({ today, deadlines }: { today: string; deadlines: Deadline[] }) {
  const greeting = greetingOfVisit(deadlines);
  const welcomeDone = useWelcome((s) => s.done);
  const next = nextExams(deadlines, today, 1)[0];
  const bacLine = bacCountdownLine(deadlines, today);
  return (
    <header className="mb-7 sm:mb-9">
      <p className="text-sm text-muted">{capitalizeFirst(formatLongDate(today))}</p>
      <h1 className={`mt-1 ${GREETING_TITLE_CLASS}`}>
        {/* The welcome screen lands here; the title appears when it is over. */}
        <span data-greeting-target className={welcomeDone ? undefined : 'opacity-0'}>
          {greeting.title}
        </span>
      </h1>
      <p className="mt-2 text-sm text-muted">
        {next ? (
          <>
            Prochain DS : <span className="font-medium text-text">{next.title}</span>
            <span className="tabular-nums"> · {countdown(next.date, today).label}</span>
          </>
        ) : (
          greeting.subtitle
        )}
      </p>
      {bacLine && <p className="mt-1 text-caption tabular-nums text-muted">{bacLine}</p>}
    </header>
  );
}

function TodayCard({ today }: { today: string }) {
  const data = useAppStore(useShallow(pickData));
  const setReviewed = useAppStore((s) => s.setReviewed);
  const subjectById = new Map(data.subjects.map((s) => [s.id, s]));
  const list = todayRevisions(data, today, TODAY_SHOWN);
  const total = list.todo + list.done;
  const hidden = list.todo - list.items.filter((i) => !i.unit.reviewedToday).length;
  const anyExam = nextExams(data.deadlines, today, 1).length > 0;
  const soon = splitDeadlines(
    data.deadlines.filter((d) => EXAM_TYPES.includes(d.type)),
    today,
  ).upcoming.filter((d) => daysBetween(today, d.date) <= PROGRAM_REMINDER_DAYS);
  // The themes typed for the nearest DS that still has some to revise, checked right here.
  const withTopics = soon.find((d) => {
    const p = topicProgress(d);
    return p.total > 0 && p.done < p.total;
  });
  // Gentle reminder: a DS within 14 days with neither program nor theme (« thème à définir »).
  const toDefine = soon.filter((d) => !d.topics?.length && examProgram(d, data, today).needsProgram);

  return (
    <Card flush aria-labelledby="today-card-title" className="flex flex-col">
      <div className="px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
        <CardHeader
          id="today-card-title"
          title={TITLE}
          detail={total > 0 ? `${list.done} sur ${total} cochée${total > 1 ? 's' : ''} aujourd’hui` : undefined}
          link={anyExam ? <CardLink to="/planning">Planning</CardLink> : undefined}
        />
        {total > 0 && <ProgressBar className="mt-3 h-1" value={list.done / total} label="Révisions cochées aujourd’hui" />}
      </div>

      {list.items.length > 0 && (
        <ul className="divide-y divide-border/70 border-t border-border/70">
          {list.items.map(({ unit, deadline }) => (
            <RevisionRow
              key={`${unit.kind}:${unit.id}`}
              unit={unit}
              subject={subjectById.get(unit.subjectId)}
              context={`pour « ${deadline.title} » · ${countdown(deadline.date, today).label}`}
              onToggle={(reviewed) => setReviewed(unit.kind, unit.id, reviewed)}
            />
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <p className="border-t border-border/70 px-5 py-3 text-caption text-muted sm:px-6">
          + {hidden} autre{hidden > 1 ? 's' : ''} dans le{' '}
          <Link to="/planning" className="font-medium text-text underline decoration-border-strong underline-offset-4">
            Planning
          </Link>
        </p>
      )}
      {total > 0 && list.todo === 0 && (
        <p className="border-t border-border/70 px-5 py-3 text-sm font-medium text-success sm:px-6">Tout est coché pour aujourd’hui. Bien joué.</p>
      )}

      {withTopics && (
        <div className="border-t border-border/70 px-5 pb-2 pt-3 sm:px-6">
          <Link
            to={`/echeances/${withTopics.id}`}
            className="text-caption text-muted underline decoration-border-strong underline-offset-4"
          >
            Thèmes de « {withTopics.title} » · {countdown(withTopics.date, today).label}
          </Link>
          <DeadlineTopics deadline={withTopics} readOnly className="mt-2" />
        </div>
      )}

      {total === 0 && !withTopics && (
        <div className="flex flex-1 flex-col justify-center px-5 pb-6 pt-2 sm:px-6">
          <p className="text-sm font-medium text-text">Aucune séance prévue.</p>
          <p className="mt-1 text-sm text-muted">
            {anyExam ? 'Choisis les chapitres de ton prochain DS pour savoir quoi revoir.' : 'Ajoute tes DS : les chapitres à revoir s’afficheront ici.'}
          </p>
          {!anyExam && (
            <Link to="/echeances" className="mt-3 inline-flex items-center gap-1.5 self-start text-sm font-medium text-text underline decoration-border-strong underline-offset-4">
              <CalendarPlus size={15} aria-hidden="true" /> Ajouter un DS
            </Link>
          )}
        </div>
      )}

      {toDefine.length > 0 && (
        <ul className="mt-auto border-t border-border/70 bg-surface-sunken/50 px-5 py-3 sm:px-6" aria-label="Thèmes à définir">
          {toDefine.slice(0, 2).map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 py-1 text-sm">
              <span className="min-w-0 text-muted">
                <span className="text-text">{d.title}</span> · thème à définir
              </span>
              <Link to={`/echeances/${d.id}`} className="inline-flex shrink-0 items-center gap-1 text-caption font-medium text-text underline decoration-border-strong underline-offset-4">
                <ListChecks size={14} aria-hidden="true" /> Préciser
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function NextExamsCard({ today }: { today: string }) {
  const data = useAppStore(useShallow(pickData));
  const subjectById = new Map(data.subjects.map((s) => [s.id, s]));
  const upcoming = splitDeadlines(data.deadlines, today).upcoming;
  const more = upcoming.length - NEXT_SHOWN;
  return (
    <Card flush aria-labelledby="next-exams-title" className="flex flex-col">
      <div className="px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
        <CardHeader id="next-exams-title" title="Prochains DS" link={<CardLink to="/echeances">Calendrier</CardLink>} />
      </div>
      {upcoming.length === 0 ? (
        <div className="flex flex-1 flex-col justify-center px-5 pb-6 pt-2 sm:px-6">
          <p className="text-sm font-medium text-text">Aucun DS à venir.</p>
          <Link to="/echeances" className="mt-3 inline-flex items-center gap-1.5 self-start text-sm font-medium text-text underline decoration-border-strong underline-offset-4">
            <CalendarPlus size={15} aria-hidden="true" /> Ajouter un DS
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-border/70 border-t border-border/70">
          {upcoming.slice(0, NEXT_SHOWN).map((deadline) => {
            const remaining = countdown(deadline.date, today);
            const subject: Subject | undefined = subjectById.get(deadline.subjectId);
            const Icon = subjectIcon(subject?.name ?? '');
            const topics = topicSummary(deadline);
            const needsProgram = !topics && EXAM_TYPES.includes(deadline.type) && examProgram(deadline, data, today).needsProgram;
            return (
              <li key={deadline.id}>
                <Link
                  to={`/echeances/${deadline.id}`}
                  className="flex items-center gap-3 px-5 py-3 sm:px-6"
                  aria-label={`${deadline.title}, ${remaining.label}${topics ? `, ${topics}` : ''}`}
                >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-text" aria-hidden="true">
                  <Icon size={17} strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-text">{deadline.title}</p>
                  <p className="truncate text-caption text-muted">
                    {subject?.name ?? 'Matière inconnue'} · {formatShortDate(deadline.date)}
                    {deadline.startTime && ` · ${deadline.startTime}`}
                    {topics && ` · ${topics}`}
                    {needsProgram && ' · thème à définir'}
                  </p>
                </div>
                <span className={`shrink-0 text-heading tabular-nums ${remaining.days <= 3 ? 'text-warning' : 'text-text'}`}>{remaining.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {more > 0 && (
        <p className="mt-auto border-t border-border/70 px-5 py-3 text-caption text-muted sm:px-6">
          + {more} autre{more > 1 ? 's' : ''} échéance{more > 1 ? 's' : ''} à venir
        </p>
      )}
    </Card>
  );
}

function dayLabel(day: DayDot): string {
  const date = formatLongDate(day.date);
  if (day.isFuture) return `${date} : à venir${day.exam ? ', DS' : ''}`;
  const what = day.active
    ? [day.minutes > 0 ? formatDuration(day.minutes) : null, day.reviews > 0 ? `${day.reviews} révision${day.reviews > 1 ? 's' : ''}` : null]
        .filter(Boolean)
        .join(', ')
    : 'rien de révisé';
  return `${date} : ${what}${day.exam ? ', DS' : ''}`;
}

function WeekCard({ today }: { today: string }) {
  const data = useAppStore(useShallow((s) => ({ studySessions: s.studySessions, fiches: s.fiches, chapters: s.chapters, deadlines: s.deadlines })));
  const week = weekDots(data, today);
  const detail = `${week.activeDays} jour${week.activeDays > 1 ? 's' : ''} sur 7${week.minutes > 0 ? ` · ${formatDuration(week.minutes)}` : ''}`;
  return (
    <Card aria-labelledby="week-dots-title">
      <CardHeader id="week-dots-title" title="Cette semaine" detail={detail} />
      <ol className="mt-5 grid grid-cols-7 gap-1 text-center">
        {week.days.map((day) => (
          <li key={day.date} aria-label={dayLabel(day)} className="flex flex-col items-center gap-2">
            <span className={`text-caption ${day.isToday ? 'font-semibold text-text' : 'text-muted'}`} aria-hidden="true">
              {day.letter}
            </span>
            <span
              aria-hidden="true"
              className={`block h-3.5 w-3.5 rounded-full ${
                day.active
                  ? 'bg-primary'
                  : day.isToday
                    ? 'border-2 border-primary'
                    : day.isFuture
                      ? 'border border-border-strong/50'
                      : 'bg-surface-sunken'
              }`}
            />
            <span className="h-4 text-[0.625rem] font-semibold uppercase tracking-wide text-muted" aria-hidden="true">
              {day.exam ? 'DS' : ''}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function SubjectsCard({ today }: { today: string }) {
  const data = useAppStore(useShallow((s) => ({ subjects: s.subjects, chapters: s.chapters })));
  const lines = subjectMemories(data, today);
  return (
    <Card aria-labelledby="subjects-bars-title">
      <CardHeader id="subjects-bars-title" title="Matières" detail="Mémoire estimée aujourd’hui" link={<CardLink to="/revisions">Révisions</CardLink>} />
      {lines.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Note tes fiches et tes révisions : la mémoire de chaque matière s’affichera ici.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3.5">
          {lines.slice(0, SUBJECTS_SHOWN).map(({ subject, average, studied, weak }) => {
            const Icon = subjectIcon(subject.name);
            const value = average ?? 0;
            const low = value < MEMORY_PARAMS.weakBelow;
            return (
              <li key={subject.id}>
                <div className="flex items-center gap-2 text-sm">
                  <Icon size={15} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-text">{subject.name}</span>
                  <span className="shrink-0 text-caption tabular-nums text-muted">
                    {weak > 0 ? `${weak} à revoir · ` : ''}
                    {studied} ch.
                  </span>
                  <span className={`w-10 shrink-0 text-right text-sm font-medium tabular-nums ${low ? 'text-warning' : 'text-text'}`}>{percent(value)} %</span>
                </div>
                <ProgressBar className="mt-1.5 h-1" value={value} tone={low ? 'warning' : 'primary'} label={`Mémoire en ${subject.name} : ${percent(value)} %`} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export function HomePage() {
  const deadlines = useAppStore((s) => s.deadlines);
  const hasSubjects = useAppStore((s) => s.subjects.length > 0);
  // The clock moves every minute: the evening screen appears at 17:00 and goes at midnight by itself.
  const [now, setNow] = useState(() => new Date());
  const [eveHidden, setEveHidden] = useState(() => readEveHidden(todayLocal()));

  useEffect(() => {
    document.title = `${TITLE} · ${APP_NAME}`;
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const today = todayLocal(now);
  const eve = !eveHidden && readVeilleEnabled() ? eveOfExam(deadlines, now) : [];

  if (eve.length > 0) {
    return (
      <>
        <Header today={today} deadlines={deadlines} />
        <EveScreen
          exams={eve}
          today={today}
          onLeave={() => {
            writeEveHidden(today);
            setEveHidden(true);
          }}
        />
      </>
    );
  }

  return (
    <>
      <Header today={today} deadlines={deadlines} />

      {!hasSubjects && <FirstSteps />}

      {/* The first view of Paulin's mock-up: four cards, nothing more. */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <TodayCard today={today} />
        <NextExamsCard today={today} />
        <WeekCard today={today} />
        <SubjectsCard today={today} />
      </div>

      {/* Below the first view: the timer, the homework and the time spent. */}
      <div className="mt-8">
        {hasSubjects && <TimerCard className="mb-5" />}
        <HomeworkCard today={today} />
        {hasSubjects && <StudyWeekCard className="mb-5" today={today} />}
        {hasSubjects && <CoachCard />}
      </div>
    </>
  );
}
