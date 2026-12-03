import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Plus } from 'lucide-react';
import { Button } from '../../ui/Button';
import { PageHeader } from '../../ui/PageHeader';
import { useAppStore } from '../../store/useAppStore';
import { sortSubjects } from '../subjects/subjects';
import { BacPanel } from '../tracking/BacPanel';
import { GradeDialog } from '../tracking/GradeDialog';
import { GradesPanel, type GradeTarget } from '../tracking/GradesPanel';
import { gradeItems } from '../tracking/tracking';
import { AverageCurve } from './AverageCurve';
import { TargetSimulator } from './TargetSimulator';

/**
 * « Moyennes »: always visible. The general average, the grades and the average of each subject, the mark to aim for
 * at the next test, the curve of a subject, and the projection of the bac. The calculations live in
 * `tracking.ts`, `bac.ts` and `simulator.ts`; this page only lays them out.
 */
export function GradesPage() {
  const data = useAppStore(useShallow((s) => ({ subjects: s.subjects, grades: s.grades, copies: s.copies })));
  const [editing, setEditing] = useState<GradeTarget>();
  const subjects = sortSubjects(data.subjects);
  const items = gradeItems(data);

  return (
    <>
      <PageHeader
        title="Moyennes"
        subtitle="Tes notes, ta moyenne et ta note du bac, estimées à partir de ce que tu saisis."
        actions={
          subjects.length > 0 && (
            <Button onClick={() => setEditing({})} className="min-h-11">
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" /> Ajouter une note
            </Button>
          )
        }
      />
      <div className="flex flex-col gap-5 md:gap-6">
        <GradesPanel onEdit={setEditing} />
        {subjects.length > 0 && (
          <>
            <TargetSimulator subjects={subjects} items={items} />
            <AverageCurve subjects={subjects} items={items} />
            <BacPanel />
          </>
        )}
      </div>
      {editing && <GradeDialog grade={editing.grade} deadline={editing.deadline} onClose={() => setEditing(undefined)} />}
    </>
  );
}
