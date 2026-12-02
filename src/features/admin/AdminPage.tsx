// Page « Admin » (route #/admin): accounts of the online service, what each one stores (sizes only), adding an
// account, actions on an account, and the journal of the admins. Every call is checked by the server
// (docs/supabase/004-admin.sql); this page only shows what the server agrees to give. Loaded on demand.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { RefreshCw, Shield, UserPlus } from 'lucide-react';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Field } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { inputClass } from '../../ui/styles';
import { SignInForm } from '../account/AccountSection';
import { formatDateTime } from '../account/cloudSync';
import {
  loadCloudBackend,
  type AdminAccount,
  type AdminActionName,
  type AdminLogEntry,
  type AdminOverview,
  type CloudBackend,
  type CloudUser,
} from '../account/cloudBackend';
import { ACTION_LABELS, actionsFor, answerText, dataSummary, formatKb, logActionText, needsConfirmation } from './adminView';

const LOG_SHOWN = 30;

type Data = { overview: AdminOverview; accounts: AdminAccount[]; log: AdminLogEntry[] };

type View =
  | { phase: 'loading' }
  | { phase: 'no-service' }
  | { phase: 'signed-out'; backend: CloudBackend }
  | { phase: 'not-admin'; email: string }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; backend: CloudBackend; me: { id: string; permanent: boolean }; data: Data };

type Pending = { action: AdminActionName; account: AdminAccount };

export function AdminPage() {
  const [backend, setBackend] = useState<CloudBackend | null>(null);
  const [user, setUser] = useState<CloudUser | null | undefined>(undefined);
  const [view, setView] = useState<View>({ phase: 'loading' });
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);

  useEffect(() => {
    let active = true;
    loadCloudBackend()
      .then(async (loaded) => {
        if (!active) return;
        if (!loaded?.admin) return setView({ phase: 'no-service' });
        setBackend(loaded);
        setUser(await loaded.getUser());
      })
      .catch(() => active && setView({ phase: 'error', message: 'Impossible de joindre le serveur (pas de réseau ?).' }));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => (backend ? backend.onUserChange((next) => setUser((previous) => (previous?.id === next?.id ? previous : next))) : undefined), [backend]);

  const refresh = useCallback(async () => {
    if (!backend?.admin) return;
    if (!user) return setView({ phase: 'signed-out', backend });
    const status = await backend.admin.status();
    if (!status.ok) return setView({ phase: 'error', message: status.error.message });
    if (!status.value.admin) return setView({ phase: 'not-admin', email: user.email });
    const [overview, accounts, log] = await Promise.all([backend.admin.overview(), backend.admin.accounts(), backend.admin.log(LOG_SHOWN)]);
    if (!overview.ok) return setView({ phase: 'error', message: overview.error.message });
    if (!accounts.ok) return setView({ phase: 'error', message: accounts.error.message });
    setView({
      phase: 'ready',
      backend,
      me: { id: user.id, permanent: status.value.permanent },
      data: { overview: overview.value, accounts: accounts.value, log: log.ok ? log.value : [] },
    });
  }, [backend, user]);

  useEffect(() => {
    if (user !== undefined) void refresh();
  }, [user, refresh]);

  async function run(action: AdminActionName, account: AdminAccount) {
    if (view.phase !== 'ready' || !view.backend.admin) return;
    setPending(null);
    setBusy(true);
    const result = await view.backend.admin.act(action, account.id);
    setBusy(false);
    setNotice(result.ok ? `${ACTION_LABELS[action]} (${account.email}) : ${answerText(result.value)}` : result.error.message);
    await refresh();
  }

  return (
    <>
      <PageHeader
        title="Admin"
        subtitle="Les comptes en ligne du Dashboard : qui les utilise, ce qu’ils stockent (la taille seulement, jamais le contenu), et les actions sur un compte."
        actions={
          view.phase === 'ready' ? (
            <Button variant="secondary" onClick={() => void refresh()} disabled={busy}>
              <RefreshCw size={16} aria-hidden="true" /> Actualiser
            </Button>
          ) : undefined
        }
      />
      {view.phase === 'loading' && <p className="text-sm text-muted">Chargement…</p>}
      {view.phase === 'no-service' && (
        <Card>
          <p className="text-sm text-muted">Le service en ligne n’est pas branché sur cette version du site : pas de comptes à gérer.</p>
        </Card>
      )}
      {view.phase === 'error' && (
        <Card tone="danger">
          <p className="text-sm text-danger" role="alert">
            {view.message}
          </p>
          <Button variant="secondary" className="mt-3" onClick={() => void refresh()}>
            Réessayer
          </Button>
        </Card>
      )}
      {view.phase === 'signed-out' && (
        <Card>
          <SignInForm backend={view.backend} onSignedIn={setUser} intro="Connecte-toi avec un compte administrateur." />
        </Card>
      )}
      {view.phase === 'not-admin' && (
        <Card>
          <p className="text-sm text-muted">
            Le compte <strong className="text-text">{view.email}</strong> n’est pas administrateur.
          </p>
        </Card>
      )}
      {view.phase === 'ready' && (
        <div className="flex flex-col gap-6">
          {notice && (
            <p className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm text-text" role="status">
              {notice}
            </p>
          )}
          <Overview overview={view.data.overview} />
          <NewAccountForm
            onCreate={async (email) => {
              if (!view.backend.admin) return false;
              const result = await view.backend.admin.createAccount(email);
              const ok = result.ok && result.value === 'ok';
              setNotice(result.ok ? (ok ? `Compte créé pour ${email}. La personne se connecte avec le code reçu par e-mail.` : answerText(result.value)) : result.error.message);
              if (ok) await refresh();
              return ok;
            }}
          />
          <Card aria-labelledby="accounts-title">
            <h2 id="accounts-title" className="text-heading text-brand">
              Comptes ({view.data.accounts.length})
            </h2>
            <ul className="mt-3 flex flex-col divide-y divide-border">
              {view.data.accounts.map((account) => (
                <li key={account.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 break-all text-sm font-semibold text-text">
                      {account.email}
                      {account.permanent && <Badge tone="primary">Propriétaire</Badge>}
                      {account.admin && !account.permanent && <Badge tone="primary">Admin</Badge>}
                      {account.banned && <Badge tone="danger">Bloqué</Badge>}
                      {account.id === view.me.id && <Badge>Toi</Badge>}
                    </p>
                    <p className="text-caption text-muted">
                      Créé le {account.createdOn.split('-').reverse().join('/')} ·{' '}
                      {account.lastSignIn ? `dernière connexion ${formatDateTime(account.lastSignIn)}` : 'jamais connecté'}
                    </p>
                    <p className="text-caption text-muted">
                      {dataSummary(account)}
                      {account.dataUpdatedAt && ` · envoyées ${formatDateTime(account.dataUpdatedAt)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {actionsFor(account, view.me).map((action) => (
                      <Button
                        key={action}
                        variant={action === 'supprimer' || action === 'bannir' ? 'danger' : 'secondary'}
                        disabled={busy}
                        onClick={() => (needsConfirmation(action) ? setPending({ action, account }) : void run(action, account))}
                      >
                        {ACTION_LABELS[action]}
                      </Button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card aria-labelledby="log-title">
            <h2 id="log-title" className="text-heading text-brand">
              Journal des admins
            </h2>
            {view.data.log.length === 0 ? (
              <p className="mt-1 text-sm text-muted">Aucune action pour l’instant.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1 text-sm text-text">
                {view.data.log.map((entry, index) => (
                  <li key={index}>
                    <span className="text-muted">{formatDateTime(entry.at)} :</span> {entry.admin} {logActionText(entry.action)}
                    {entry.target ? ` ${entry.target}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
      {pending && (
        <ConfirmDialog
          title={`${ACTION_LABELS[pending.action]} ce compte ?`}
          message={
            pending.action === 'supprimer'
              ? `Le compte ${pending.account.email} et toutes ses données en ligne seront supprimés définitivement.`
              : `${pending.account.email} sera déconnecté et ne pourra plus se connecter tant qu’il est bloqué.`
          }
          confirmLabel={ACTION_LABELS[pending.action]}
          onConfirm={() => void run(pending.action, pending.account)}
          onCancel={() => setPending(null)}
        />
      )}
    </>
  );
}

function Overview({ overview }: { overview: AdminOverview }) {
  const tiles: [string, string][] = [
    ['Comptes', String(overview.accounts)],
    ['Avec des données', String(overview.withData)],
    ['Connectés (7 jours)', String(overview.active7Days)],
    ['Synchronisés (7 jours)', String(overview.saved7Days)],
    ['Données', formatKb(overview.dataKb)],
    ['Fichiers des copies', `${overview.files} · ${formatKb(overview.filesKb)}`],
    ['Base de données', `${formatKb(overview.databaseKb)} / 500 Mo`],
  ];
  return (
    <Card aria-labelledby="overview-title">
      <h2 id="overview-title" className="flex items-center gap-2 text-heading text-brand">
        <Shield size={20} aria-hidden="true" /> Vue d’ensemble
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-control border border-border bg-surface-sunken/50 px-3 py-2">
            <dt className="text-caption text-muted">{label}</dt>
            <dd className="text-lg font-semibold text-text">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function NewAccountForm({ onCreate }: { onCreate: (email: string) => Promise<boolean> }) {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = email.trim();
    if (!clean) return;
    setSending(true);
    const ok = await onCreate(clean);
    setSending(false);
    if (ok) setEmail('');
  }

  return (
    <Card aria-labelledby="new-account-title">
      <h2 id="new-account-title" className="flex items-center gap-2 text-heading text-brand">
        <UserPlus size={20} aria-hidden="true" /> Ajouter un compte
      </h2>
      <p className="mt-1 text-sm text-muted">Les inscriptions sont ouvertes : n’importe qui peut créer son compte depuis Paramètres → Compte en ligne. Ici, tu peux aussi en créer un pour quelqu’un. Chaque compte est privé : personne, même un admin, ne voit les cours d’un autre depuis l’app.</p>
      <form className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(event) => void submit(event)}>
        <Field label="Adresse e-mail" htmlFor="admin-new-email" className="sm:flex-1">
          <input id="admin-new-email" type="email" autoComplete="off" className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        <Button type="submit" disabled={sending || !email.trim()}>
          Créer le compte
        </Button>
      </form>
    </Card>
  );
}
