// Sign-in screen shown before the app (AuthGate), same flow as Paulin's other app: e-mail + password, account
// creation (activated by the link of an e-mail), « Mot de passe oublié » (link by e-mail, then a new password),
// which is also how an account created by an admin chooses its first password.
import { useState, type FormEvent, type ReactNode } from 'react';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { inputClass } from '../../ui/styles';
import { isEmailLike, type CloudUser, type PasswordAuth } from '../account/cloudBackend';

export type AuthMode = 'login' | 'signup' | 'forgot' | 'new-password';

const LAST_EMAIL_KEY = 'dashboard-cours:last-email';

function lastEmail(): string {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

function rememberEmail(email: string) {
  try {
    localStorage.setItem(LAST_EMAIL_KEY, email.trim().toLowerCase());
  } catch {
    // Private window: the address is simply not pre-filled next time.
  }
}

const TITLES: Record<AuthMode, [string, string]> = {
  login: ['Connexion', 'Retrouve tes cours, tes fiches et ton planning.'],
  signup: ['Créer un compte', 'Ton compte est privé : personne d’autre ne voit tes cours.'],
  forgot: ['Mot de passe oublié', 'Tu reçois un lien par e-mail : clique dessus pour choisir ton nouveau mot de passe.'],
  'new-password': ['Nouveau mot de passe', 'Choisis ton nouveau mot de passe.'],
};

function PasswordInput({ id, label, value, onChange, autoComplete, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; placeholder: string }) {
  const [shown, setShown] = useState(false);
  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <input id={id} type={shown ? 'text' : 'password'} className={`${inputClass} pr-10`} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} placeholder={placeholder} required minLength={6} />
        <button type="button" className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-text" onClick={() => setShown(!shown)} aria-label={shown ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
          {shown ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
    </Field>
  );
}

type Props = { auth: PasswordAuth; onSignedIn: (user: CloudUser) => void; initialMode?: AuthMode };

export function AuthScreen({ auth, onSignedIn, initialMode = 'login' }: Props) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState(lastEmail);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [wrongPassword, setWrongPassword] = useState(false);
  /** After sign-up or « mot de passe oublié »: only the message stays, the person goes to their e-mails. */
  const [sent, setSent] = useState(false);

  function go(next: AuthMode) {
    setMode(next);
    setError(null);
    setInfo(null);
    setWrongPassword(false);
    setSent(false);
    setPassword('');
    setConfirm('');
  }

  async function sendResetLink() {
    if (!isEmailLike(email)) return setError('Saisis une adresse e-mail complète.');
    setBusy(true);
    setError(null);
    setWrongPassword(false);
    const result = await auth.sendReset(email);
    setBusy(false);
    if (!result.ok) return setError(result.message);
    rememberEmail(email);
    setMode('forgot');
    setSent(true);
    setInfo(`E-mail envoyé à ${email.trim()} (regarde aussi dans les indésirables). Clique sur le lien qu’il contient pour choisir ton nouveau mot de passe.`);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setWrongPassword(false);
    if (mode === 'forgot') return void sendResetLink();
    if (mode !== 'new-password' && !isEmailLike(email)) return setError('Saisis une adresse e-mail complète.');
    if (password.length < 6) return setError('Mot de passe trop court : au moins 6 caractères.');
    if ((mode === 'signup' || mode === 'new-password') && password !== confirm) return setError('Les deux mots de passe ne sont pas identiques.');
    setBusy(true);
    const result = mode === 'login' ? await auth.signIn(email, password) : mode === 'signup' ? await auth.signUp(email, password) : await auth.setPassword(password);
    setBusy(false);
    if (!result.ok) {
      if (result.wrongPassword && mode === 'login') return setWrongPassword(true);
      return setError(result.message);
    }
    if (mode !== 'new-password') rememberEmail(email);
    if (result.user) return onSignedIn(result.user);
    // Sign-up waiting for the link of the confirmation e-mail.
    setSent(true);
    setInfo(`Presque fini ! Un e-mail de confirmation vient d’être envoyé à ${email.trim()}. Clique sur le lien qu’il contient pour activer ton compte (pense à regarder dans les indésirables).`);
  }

  const link = (label: string, target: AuthMode) => (
    <button key={label} type="button" className="text-sm font-medium text-text underline decoration-border-strong/50 underline-offset-4 hover:decoration-text" onClick={() => go(target)}>
      {label}
    </button>
  );

  const links: Record<AuthMode, ReactNode[]> = {
    login: [link('Créer un compte', 'signup'), link('Mot de passe oublié ou première connexion ?', 'forgot')],
    signup: [link('J’ai déjà un compte', 'login')],
    forgot: [link('Retour à la connexion', 'login')],
    'new-password': [],
  };

  const submitLabel: Record<AuthMode, string> = {
    login: 'Se connecter',
    signup: 'Créer mon compte',
    forgot: 'Recevoir le lien',
    'new-password': 'Enregistrer le mot de passe',
  };

  const [title, subtitle] = TITLES[mode];

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="mb-8 flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-[0.6rem] bg-primary text-primary-foreground">
          <GraduationCap size={17} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className="text-[0.9375rem] font-semibold tracking-tight text-brand">Dashboard Cours</span>
      </div>
      <div className="surface-card w-full max-w-sm rounded-card border border-border/70 bg-surface p-6 sm:p-8">
        <h1 className="text-title text-brand">{title}</h1>
        <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
        {info && (
          <p className="mt-4 rounded-control bg-success-soft px-3 py-2.5 text-sm text-text" role="status">
            {info}
          </p>
        )}
        {!sent && (
          <form className="mt-6 flex flex-col gap-4" onSubmit={(event) => void submit(event)} noValidate>
            {mode !== 'new-password' && (
              <Field label="E-mail" htmlFor="auth-email">
                <input id="auth-email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" autoCapitalize="off" placeholder="prenom@exemple.fr" required />
              </Field>
            )}
            {mode !== 'forgot' && (
              <PasswordInput
                id="auth-password"
                label={mode === 'new-password' ? 'Nouveau mot de passe' : 'Mot de passe'}
                value={password}
                onChange={setPassword}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder={mode === 'login' ? 'Ton mot de passe' : '6 caractères minimum'}
              />
            )}
            {(mode === 'signup' || mode === 'new-password') && (
              <PasswordInput id="auth-password-confirm" label="Confirmer le mot de passe" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Le même mot de passe" />
            )}
            {wrongPassword && (
              <p className="text-sm text-danger" role="alert">
                Mot de passe incorrect —{' '}
                <button type="button" className="font-semibold underline" onClick={() => void sendResetLink()}>
                  le réinitialiser
                </button>
              </p>
            )}
            {error && (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy} className="mt-1 min-h-11 w-full">
              {busy ? 'Un instant…' : submitLabel[mode]}
            </Button>
          </form>
        )}
        <div className="mt-6 flex flex-col items-start gap-2.5 border-t border-border/70 pt-5">{sent ? [link('Retour à la connexion', 'login')] : links[mode]}</div>
      </div>
    </main>
  );
}
