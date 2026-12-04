import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Pencil, Settings2 } from 'lucide-react';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { todayLocal } from '../../lib/dates';
import { subjectIcon } from '../../lib/subjectIcon';
import { useAppStore } from '../../store/useAppStore';
import { sortSubjects } from '../subjects/subjects';
import { BacLineDialog, BacSettingsDialog } from './BacDialogs';
import {
  BAC_GROUP_LABELS,
  BAC_SOURCE_LABELS,
  bestLever,
  effectiveLinks,
  linkKeys,
  projectBac,
  schoolPeriods,
  subjectYear,
  type BacGroup,
  type ResolvedLine,
} from './bac';
import { formatAverage, formatDecimal, gradeItems } from './tracking';

const GROUPS: BacGroup[] = ['cc1', 'cc2', 'anticipated', 'final', 'option'];

/**
 * The bac (P2-M27): projected mark and mention from the known marks, the averages of terminale and the marks
 * the student supposes; averages of the year by period; the detail of every coefficient.
 */
export function BacPanel() {
  const data = useAppStore(useShallow((s) => ({ subjects: s.subjects, grades: s.grades, copies: s.copies, bac: s.settings.bac })));
  const [editing, setEditing] = useState<ResolvedLine>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const today = todayLocal();
  const subjects = sortSubjects(data.subjects);
  const items = gradeItems(data);
  const projection = projectBac({ bac: data.bac, subjects, items, today });
  const lever = bestLever(projection);
  const periods = schoolPeriods(data.bac?.periodEnds, today);
  const links = effectiveLinks(subjects, data.bac);
  const nameOf = (id: string | undefined) => subjects.find((s) => s.id === id)?.name;

  // Subjects of terminale behind a bac line, once each, in the order of the bac.
  const yearRows = linkKeys(data.bac)
    .map(({ key, label }) => ({ key, label, subjectId: links[key] }))
    .filter((row, index, all): row is typeof row & { subjectId: string } => !!row.subjectId && all.findIndex((r) => r.subjectId === row.subjectId) === index);

  return (
    <>
      <Card aria-labelledby="bac-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="bac-title" className="flex items-center gap-2 text-heading text-brand">
              Note du bac projetée <Badge>estimation</Badge>
            </h2>
            <p className="mt-3 text-hero tabular-nums text-brand">
              {projection.average === null ? (
                <span aria-label="Pas encore de projection">—</span>
              ) : (
                <>
                  {formatDecimal(projection.average)}
                  <span className="text-heading font-medium text-muted">/20</span>
                </>
              )}
            </p>
            {projection.mention && (
              <p className="mt-2">
                <Badge tone={projection.mention.tone}>{projection.mention.label}</Badge>
              </p>
            )}
          </div>
          <Button variant="secondary" onClick={() => setSettingsOpen(true)} className="min-h-11">
            <Settings2 size={16} strokeWidth={1.75} aria-hidden="true" /> Réglages du bac
          </Button>
        </div>
        <ul className="mt-3 flex flex-col gap-1 text-caption text-muted">
          <li>
            Calculée sur {projection.covered} coefficients sur {projection.total}. Les lignes sans note sont laissées de côté.
          </li>
          {projection.knownAverage !== null && <li>Notes déjà connues seules : {formatAverage(projection.knownAverage)}/20.</li>}
          {projection.next && (
            <li className="font-medium text-text">
              Il manque {formatDecimal(projection.next.missing)} point de moyenne pour « {projection.next.label} » ({projection.next.at}/20)
              {lever ? `, par exemple ${formatDecimal(lever.points, 1)} point${lever.points >= 2 ? 's' : ''} de plus en ${nameOf(lever.line.subjectId) ?? lever.line.label}.` : '.'}
            </li>
          )}
          <li>
            Projection : notes connues, puis tes notes supposées, puis tes moyennes de terminale. Le jury peut harmoniser les notes de contrôle
            continu : ce n’est jamais une note officielle.
          </li>
        </ul>
      </Card>

      <Card aria-labelledby="bac-year-title">
        <h2 id="bac-year-title" className="text-heading text-brand">
          Tes moyennes de l’année
        </h2>
        <p className="mt-0.5 text-caption text-muted">
          Moyenne de chaque période, puis moyenne des périodes, comme le livret scolaire. Les périodes se règlent dans « Réglages du bac ».
        </p>
        {yearRows.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Relie tes matières au bac dans « Réglages du bac » pour voir leurs moyennes ici.</p>
        ) : (
          <div className="-mx-1 mt-4 overflow-x-auto px-1">
            <table className="w-full min-w-[22rem] text-sm">
              <thead>
                <tr className="text-left text-caption text-muted">
                  <th scope="col" className="py-1.5 pr-2 font-semibold">
                    Matière
                  </th>
                  {periods.map((p) => (
                    <th key={p.label} scope="col" className="px-1.5 py-1.5 text-right font-semibold">
                      {p.label}
                    </th>
                  ))}
                  {periods.length > 1 && (
                    <th scope="col" className="py-1.5 pl-1.5 text-right font-semibold">
                      Année
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {yearRows.map((row) => {
                  const year = subjectYear(items, row.subjectId, periods);
                  const Icon = subjectIcon(nameOf(row.subjectId));
                  return (
                    <tr key={row.subjectId}>
                      <th scope="row" className="py-2.5 pr-2 text-left font-medium">
                        <span className="flex items-center gap-2">
                          <Icon size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-muted" />
                          {nameOf(row.subjectId)}
                        </span>
                      </th>
                      {year.periods.map((avg, i) => (
                        <td key={periods[i]!.label} className="px-1.5 py-2.5 text-right tabular-nums">
                          {formatAverage(avg)}
                        </td>
                      ))}
                      {periods.length > 1 && <td className="py-2.5 pl-1.5 text-right font-medium tabular-nums">{formatAverage(year.annual)}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {GROUPS.map((group) => {
        const lines = projection.lines.filter((l) => l.group === group);
        if (lines.length === 0) return null;
        const coefs = lines.reduce((s, l) => s + l.coef, 0);
        return (
          <Card key={group} aria-labelledby={`bac-${group}-title`} flush>
            <div className="flex items-baseline justify-between gap-2 px-5 pt-5 sm:px-6 sm:pt-6">
              <h2 id={`bac-${group}-title`} className="text-heading text-brand">
                {BAC_GROUP_LABELS[group]}
              </h2>
              <span className="text-caption tabular-nums text-muted">coef. {coefs}</span>
            </div>
            <ul className="mt-2 divide-y divide-border/70">
              {lines.map((line) => (
                <li key={line.id}>
                  <button
                    type="button"
                    onClick={() => setEditing(line)}
                    className="flex min-h-[56px] w-full items-center gap-3 px-5 py-2.5 text-left text-sm hover:bg-surface-sunken/60 sm:px-6"
                    aria-label={`${line.label}, coef. ${line.coef} : ${line.value === null ? 'pas de note' : `${formatDecimal(line.value)} sur 20, ${BAC_SOURCE_LABELS[line.source!]}`}. Modifier`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{line.label}</span>
                      <span className="block truncate text-caption tabular-nums text-muted">
                        {[
                          `coef. ${line.coef}`,
                          `+1 point = +${formatDecimal(line.weight, 2)} au bac`,
                          ...(line.subjectId && line.link?.startsWith('spe') ? [nameOf(line.subjectId)] : []),
                        ].join(' · ')}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-medium tabular-nums">{line.value === null ? '—' : formatDecimal(line.value)}</span>
                      {line.source && <span className="block text-caption text-muted">{BAC_SOURCE_LABELS[line.source]}</span>}
                    </span>
                    <Pencil size={14} aria-hidden="true" className="shrink-0 text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}

      {editing && <BacLineDialog line={editing} onClose={() => setEditing(undefined)} />}
      {settingsOpen && <BacSettingsDialog onClose={() => setSettingsOpen(false)} />}
    </>
  );
}
