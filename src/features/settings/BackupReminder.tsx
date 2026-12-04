import { Link, useLocation } from 'react-router';
import { AlertTriangle } from 'lucide-react';
import { needsBackupReminder } from '../../lib/backup';
import { daysBetween, todayLocal } from '../../lib/dates';
import { hasUserData } from '../../store/data';
import { pickData, useAppStore } from '../../store/useAppStore';
import { useSyncView } from '../account/autoSync';

export function BackupReminder() {
  const lastExportAt = useAppStore((s) => s.settings.lastExportAt);
  const hasData = useAppStore((s) => hasUserData(pickData(s)));
  const { pathname } = useLocation();
  const { lastSyncedAt } = useSyncView();
  const today = todayLocal();

  if (pathname === '/parametres' || !needsBackupReminder({ lastExportAt, lastSyncedAt, hasData, today })) return null;

  const since = lastExportAt ? `dernière sauvegarde il y a ${daysBetween(lastExportAt, today)} jours` : 'aucune sauvegarde';

  return (
    <div
      role="status"
      className="surface-card mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-card border border-border bg-surface px-4 py-3 text-sm text-text"
    >
      <AlertTriangle size={16} strokeWidth={1.75} className="shrink-0 text-warning" aria-hidden="true" />
      <span>Pense à sauvegarder tes données ({since}).</span>
      <Link to="/parametres" className="inline-flex min-h-11 items-center font-medium underline decoration-border-strong/50 underline-offset-4 hover:decoration-text">
        Exporter maintenant
      </Link>
    </div>
  );
}
