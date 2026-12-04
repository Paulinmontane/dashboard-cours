import { lazy, Suspense } from 'react';
import { AccountSection } from '../account/AccountSection';
import { PageHeader } from '../../ui/PageHeader';
import { SchoolCalendarSection } from '../schedule/SchoolCalendarSection';
import { CycleTrackingSection } from '../tracking/CycleTrackingSection';
import { AppearanceSection } from './AppearanceSection';
import { BackupSection } from './BackupSection';
import { PhoneSection } from './PhoneSection';
import { PlannerSettingsForm } from './PlannerSettingsForm';
import { StorageSection } from './StorageSection';
import { VersionSection } from './VersionSection';

// « Claude connecté » (P2-M24): loaded on demand, it needs the online service anyway.
const ClaudeConnectionSection = lazy(() => import('../connector/ClaudeConnectionSection').then((module) => ({ default: module.ClaudeConnectionSection })));

// « Admin » card: only for an administrator account, loaded on demand.
const AdminLink = lazy(() => import('../admin/AdminLink').then((module) => ({ default: module.AdminLink })));

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Paramètres" subtitle="Compte en ligne, sauvegarde et stockage de tes données, calendrier scolaire et réglages du planning de révision." />
      <div className="flex flex-col gap-6">
        <AppearanceSection />
        <AccountSection />
        <Suspense fallback={null}>
          <ClaudeConnectionSection />
        </Suspense>
        <Suspense fallback={null}>
          <AdminLink />
        </Suspense>
        <PhoneSection />
        <BackupSection />
        <StorageSection />
        <SchoolCalendarSection />
        <PlannerSettingsForm />
        {/* Low on the page on purpose: the private module stays discreet (P2-M10). */}
        <CycleTrackingSection />
        <VersionSection />
      </div>
    </>
  );
}
