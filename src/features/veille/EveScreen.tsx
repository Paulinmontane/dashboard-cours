import { useState } from 'react';
import { Link } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { Card } from '../../ui/Card';
import { pickData, useAppStore } from '../../store/useAppStore';
import type { Deadline } from '../../lib/schemas';
import { DEADLINE_TYPE_LABELS } from '../deadlines/deadlines';
import { DeadlineTopics } from '../deadlines/DeadlineTopics';
import { chapterMemory, percent } from '../memory/memory';
import { examProgram } from '../revisions/revisions';
import { normalizeText } from '../command/commands';
import { EVE_CHECKLIST, eveTitle, formatEveTime, readEveChecks, writeEveChecks } from './veille';

function Checklist({ deadlineId }: { deadlineId: string }) {
  const [checked, setChecked] = useState<string[]>(() => readEveChecks(deadlineId));
  function toggle(id: string) {
    const next = checked.includes(id) ? checked.filter((c) => c !== id) : [...checked, id];
    setChecked(next);
    writeEveChecks(deadlineId, next);
  }
  return (
    <ul className="mt-2 flex flex-col" aria-label="À faire ce soir">
      {EVE_CHECKLIST.map((item) => (
        <li key={item.id}>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-text">
            <input
              type="checkbox"
              checked={checked.includes(item.id)}
              onChange={() => toggle(item.id)}
              className="h-[18px] w-[18px] shrink-0 accent-primary"
            />
            <span className={checked.includes(item.id) ? 'text-muted line-through' : undefined}>{item.label}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function ExamEve({ deadline, today }: { deadline: Deadline; today: string }) {
  const data = useAppStore(useShallow(pickData));
  const subject = data.subjects.find((s) => s.id === deadline.subjectId);
  const program = examProgram(deadline, data, today);
  const chapterById = new Map(data.chapters.map((c) => [c.id, c]));
  const headingId = `veille-${deadline.id}`;
  const heading = eveTitle(DEADLINE_TYPE_LABELS[deadline.type], subject?.name);
  // « DS de philosophie » under « Demain, DS de philosophie » says nothing new: only the time is kept then.
  const sameName = normalizeText(deadline.title) === normalizeText(heading.replace(/^Demain, /, ''));
  const time = deadline.startTime ? formatEveTime(deadline.startTime) : undefined;
  const details = sameName ? (time ? `À ${time}` : '') : [deadline.title, time].filter(Boolean).join(' · ');
  return (
    <Card aria-labelledby={headingId}>
      <h2 id={headingId} className="text-heading text-brand">
        {heading}
      </h2>
      {details && <p className="mt-0.5 text-caption tabular-nums text-muted">{details}</p>}

      <h3 className="mt-6 text-sm font-medium text-text">{program.unit === 'chapitre' ? 'Au programme' : 'Fiches à relire'}</h3>
      {program.needsProgram ? (
        <p className="mt-1 text-sm text-muted">Le programme de ce DS n’est pas encore précisé.</p>
      ) : (
        <ul className="mt-1 divide-y divide-border/70">
          {program.units.map((unit) => {
            const chapter = unit.kind === 'chapter' ? chapterById.get(unit.id) : undefined;
            const memory = chapter ? chapterMemory(chapter, data.deadlines, today).today : null;
            return (
              <li key={`${unit.kind}:${unit.id}`} className="flex min-h-[44px] items-center justify-between gap-3 text-sm">
                <Link to={unit.href} className="min-w-0 truncate text-text underline decoration-border-strong underline-offset-4">
                  {unit.title}
                </Link>
                {memory !== null && <span className="shrink-0 tabular-nums text-muted">{percent(memory)} %</span>}
              </li>
            );
          })}
        </ul>
      )}

      {deadline.notes && (
        <>
          <h3 className="mt-6 text-sm font-medium text-text">Consignes</h3>
          <p className="mt-1 whitespace-pre-line text-sm text-text">{deadline.notes}</p>
        </>
      )}

      {(deadline.topics?.length ?? 0) > 0 && (
        <>
          <h3 className="mt-6 text-sm font-medium text-text">Thèmes</h3>
          <DeadlineTopics deadline={deadline} readOnly className="mt-1" />
        </>
      )}

      <h3 className="mt-6 text-sm font-medium text-text">Avant de dormir</h3>
      <Checklist deadlineId={deadline.id} />
    </Card>
  );
}

/** The calm screen of the evening before a DS: what is on the program, a check-list, and a kind word. */
export function EveScreen({ exams, today, onLeave }: { exams: Deadline[]; today: string; onLeave: () => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4" data-testid="eve-screen">
      <p className="text-[1.0625rem] text-text">Rien de nouveau à apprendre ce soir. Relis, prépare, dors.</p>
      {exams.map((deadline) => (
        <ExamEve key={deadline.id} deadline={deadline} today={today} />
      ))}
      <button
        type="button"
        onClick={onLeave}
        className="self-start py-2 text-caption font-medium text-muted underline decoration-border-strong underline-offset-4 hover:text-text"
      >
        Voir le tableau de bord
      </button>
    </div>
  );
}
