import { type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '../../ui/PageHeader';
import { CrossingsPanel } from './CrossingsPanel';
import { ScreenPanel } from './ScreenPanel';
import { SleepPanel } from './SleepPanel';

type Tab = 'sommeil' | 'ecran' | 'croisements';
const TABS: { id: Tab; label: string }[] = [
  { id: 'sommeil', label: 'Sommeil' },
  { id: 'ecran', label: 'Écran' },
  { id: 'croisements', label: 'Croisements' },
];

function isTab(value: string | null): value is Tab {
  return TABS.some((tab) => tab.id === value);
}

/**
 * « Cycle et suivi » (P2-M10): sleep, screen time, and what they look like side by side with the grades.
 * The grades, the averages and the bac moved to the « Moyennes » page, always visible.
 * Private module: routed only when the account turned it on (Paramètres). The tab is kept in the address.
 */
export function TrackingPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('onglet');
  const tab: Tab = isTab(raw) ? raw : 'sommeil';

  function choose(next: Tab) {
    setParams(next === 'sommeil' ? {} : { onglet: next }, { replace: true });
  }

  // Arrows move between the tabs (pattern of the tabs of WAI-ARIA).
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const index = TABS.findIndex((t) => t.id === tab);
    const next = TABS[(index + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length]!.id;
    choose(next);
    document.getElementById(`tracking-tab-${next}`)?.focus();
  }

  return (
    <>
      <PageHeader
        title="Cycle et suivi"
        subtitle={
          <>
            Ton sommeil, ton temps d’écran, et ce qu’ils changent à tes notes. Visible seulement sur ton compte.
            <span className="mt-1 block">
              Tes notes et le bac sont dans{' '}
              <Link to="/moyennes" className="font-medium text-text underline decoration-border-strong underline-offset-4">
                Moyennes
              </Link>
              .
            </span>
          </>
        }
      />
      <div role="tablist" aria-label="Cycle et suivi" className="mb-5 grid grid-cols-3 rounded-control bg-surface-sunken p-1" onKeyDown={onKeyDown}>
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            id={`tracking-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls="tracking-panel"
            tabIndex={tab === id ? 0 : -1}
            onClick={() => choose(id)}
            className={`fx-press min-h-11 truncate rounded-[0.55rem] px-1 text-sm font-medium sm:px-3 ${
              tab === id ? 'bg-surface text-text shadow-card' : 'text-muted hover:text-text'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div id="tracking-panel" role="tabpanel" aria-labelledby={`tracking-tab-${tab}`} className="flex flex-col gap-5">
        {tab === 'sommeil' && <SleepPanel />}
        {tab === 'ecran' && <ScreenPanel />}
        {tab === 'croisements' && <CrossingsPanel />}
      </div>
    </>
  );
}
