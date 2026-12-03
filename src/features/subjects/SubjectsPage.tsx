import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Plus } from 'lucide-react';
import { AnimatedBars } from '../../ui/AnimatedBars';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { PageHeader } from '../../ui/PageHeader';
import { subjectIcon } from '../../lib/subjectIcon';
import { useAppStore } from '../../store/useAppStore';
import { countByStatus } from '../fiches/fiches';
import { StatusBar, StatusRing } from '../fiches/StatusChart';
import { SubjectForm } from './SubjectForm';
import { pickSubjectColor, sortSubjects } from './subjects';

export function SubjectsPage() {
  const subjects = useAppStore((s) => s.subjects);
  const fiches = useAppStore((s) => s.fiches);
  const upsertSubject = useAppStore((s) => s.upsertSubject);
  const [creating, setCreating] = useState(false);

  const addButton = (
    <Button onClick={() => setCreating(true)}>
      <Plus size={16} aria-hidden="true" /> Nouvelle matière
    </Button>
  );
  const sorted = sortSubjects(subjects);

  return (
    <>
      <PageHeader title="Matières" subtitle="Tes matières, leurs fiches et le profil de chaque prof." actions={!creating && addButton} />

      {creating && (
        <Card className="mb-6" aria-label="Nouvelle matière">
          <SubjectForm
            defaultColor={pickSubjectColor(subjects)}
            onSubmit={(subject) => {
              upsertSubject(subject);
              setCreating(false);
            }}
            onCancel={() => setCreating(false)}
          />
        </Card>
      )}

      {subjects.length > 0 && fiches.length > 0 && (
        <div className="mb-6 grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <Card aria-labelledby="fiches-status-title">
            <h2 id="fiches-status-title" className="text-heading text-brand">
              Où en sont tes fiches
            </h2>
            <p className="mb-4 mt-0.5 text-caption text-muted">Répartition par statut, toutes matières.</p>
            <StatusRing fiches={fiches} />
          </Card>
          <Card aria-labelledby="fiches-subject-title">
            <h2 id="fiches-subject-title" className="text-heading text-brand">
              Fiches par matière
            </h2>
            <p className="mb-4 mt-0.5 text-caption text-muted">Survole ou parcours au clavier pour le détail.</p>
            <AnimatedBars
              orientation="horizontal"
              label="Nombre de fiches par matière"
              data={sorted.map((subject) => {
                const count = fiches.filter((f) => f.subjectId === subject.id).length;
                const toReview = countByStatus(fiches.filter((f) => f.subjectId === subject.id)).a_revoir;
                return {
                  label: subject.name,
                  value: count,
                  valueLabel: `${count}`,
                  title: `${count} fiche${count > 1 ? 's' : ''}, ${toReview} à revoir`,
                };
              })}
            />
          </Card>
        </div>
      )}

      {subjects.length === 0 && !creating ? (
        <EmptyState
          icon={Plus}
          title="Aucune matière pour l’instant"
          text="Commence par ajouter tes matières avec leur coefficient. Tu pourras ensuite y ranger tes fiches."
          action={addButton}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {sorted.map((subject) => {
            const subjectFiches = fiches.filter((f) => f.subjectId === subject.id);
            const counts = countByStatus(subjectFiches);
            const SubjectIcon = subjectIcon(subject.name);
            return (
              <li key={subject.id}>
                <Link
                  to={`/matieres/${subject.id}`}
                  className="surface-card fx-press flex min-h-11 flex-col gap-3 rounded-card border border-border p-4 hover:border-border-strong/50"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-sunken" aria-hidden="true">
                      <SubjectIcon size={18} strokeWidth={1.75} className="text-muted" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-text">{subject.name}</span>
                      <span className="block text-caption text-muted">
                        Coef. {subject.coef} · {subjectFiches.length} fiche{subjectFiches.length > 1 ? 's' : ''}
                        {counts.a_revoir > 0 && ` · ${counts.a_revoir} à revoir`}
                      </span>
                    </span>
                    <ChevronRight size={18} strokeWidth={1.75} className="text-muted" aria-hidden="true" />
                  </span>
                  <StatusBar fiches={subjectFiches} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
