// The app opens on the sign-in screen when nobody is signed in in this browser (like Paulin's other app).
// Without online service in this build, or when the client cannot be downloaded (first visit offline), the app
// opens as before with the data of this browser. A saved session is read locally: no network needed to open.
import { useEffect, useState, type ReactNode } from 'react';
import { loadCloudBackend, type CloudBackend, type CloudUser } from '../account/cloudBackend';
import { getSyncEngine } from '../account/autoSync';
import { showToast } from '../../ui/toast';
import { AuthScreen } from './AuthScreen';
import { linkAfterSignIn, type LinkOutcome } from './linkAfterSignIn';
import { arrivedFromRecoveryLink } from './urlAuth';

const OUTCOME_TEXT: Partial<Record<LinkOutcome, string>> = {
  sent: 'Connecté : tes données sont enregistrées sur ton compte.',
  received: 'Connecté : tes données ont été récupérées.',
  choose: 'Connecté. Ce navigateur et ton compte ont des données différentes : choisis lesquelles garder dans Paramètres → Compte en ligne.',
  error: 'Connecté, mais la synchronisation n’a pas pu se faire. Réessaie depuis Paramètres → Compte en ligne.',
};

type State =
  | { phase: 'loading' }
  | { phase: 'open' }
  | { phase: 'signed-out'; backend: CloudBackend }
  /** Opened from the link of a « mot de passe oublié » e-mail: signed in, the new password is asked first. */
  | { phase: 'recovery'; backend: CloudBackend }
  | { phase: 'signed-in' };

export function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ phase: 'loading' });

  useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;
    let stopRecovery: (() => void) | undefined;
    loadCloudBackend()
      .then(async (backend) => {
        if (!active) return;
        if (!backend?.password) return setState({ phase: 'open' });
        const password = backend.password;
        let recovering = arrivedFromRecoveryLink;
        stopRecovery = password.onRecovery(() => {
          recovering = true;
          if (active) setState({ phase: 'recovery', backend });
        });
        const user = await backend.getUser();
        if (!active) return;
        // Back from the link of an e-mail: the client has read the session from the address; clean what is left.
        if (/access_token=|error_description=/.test(window.location.hash) || /[?&](code|error)=/.test(window.location.search)) {
          window.history.replaceState(window.history.state, '', `${window.location.pathname}#/`);
        }
        setState(user ? (recovering ? { phase: 'recovery', backend } : { phase: 'signed-in' }) : { phase: 'signed-out', backend });
        stop = backend.onUserChange((next) =>
          setState((previous) => {
            if (!next) return { phase: 'signed-out', backend };
            // A token refresh while choosing the new password must not skip that screen.
            return previous.phase === 'recovery' ? previous : { phase: 'signed-in' };
          }),
        );
      })
      .catch(() => active && setState({ phase: 'open' }));
    return () => {
      active = false;
      stop?.();
      stopRecovery?.();
    };
  }, []);

  async function signedIn(backend: CloudBackend, user: CloudUser) {
    setState({ phase: 'signed-in' });
    const outcome = await linkAfterSignIn(backend, user);
    const text = OUTCOME_TEXT[outcome];
    if (text) showToast(text);
    void getSyncEngine().syncNow('manual');
  }

  if (state.phase === 'recovery' && state.backend.password) {
    const backend = state.backend;
    return (
      <AuthScreen
        auth={state.backend.password}
        initialMode="new-password"
        onSignedIn={(user) => {
          showToast('Mot de passe enregistré.');
          void signedIn(backend, user);
        }}
      />
    );
  }
  if (state.phase === 'loading') return <p className="p-6 text-sm text-muted">Chargement…</p>;
  if (state.phase === 'signed-out' && state.backend.password) {
    const backend = state.backend;
    return <AuthScreen auth={state.backend.password} onSignedIn={(user) => void signedIn(backend, user)} />;
  }
  return <>{children}</>;
}
