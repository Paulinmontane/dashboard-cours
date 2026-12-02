import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { PasswordAuth } from '../account/cloudBackend';
import { AuthScreen } from './AuthScreen';

function fakeAuth(over: Partial<PasswordAuth> = {}): PasswordAuth {
  return {
    signIn: vi.fn(async () => ({ ok: true as const, user: { id: 'u1', email: 'moi@example.fr' } })),
    signUp: vi.fn(async () => ({ ok: true as const, user: null })),
    verifySignup: vi.fn(async () => ({ ok: true as const, user: null })),
    sendReset: vi.fn(async () => ({ ok: true as const, user: null })),
    setPassword: vi.fn(async () => ({ ok: true as const, user: { id: 'u1', email: 'moi@example.fr' } })),
    onRecovery: () => () => undefined,
    resetWithCode: vi.fn(async () => ({ ok: true as const, user: null })),
    ...over,
  };
}

const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('AuthScreen', () => {
  it('signs in with e-mail and password', async () => {
    const auth = fakeAuth();
    const onSignedIn = vi.fn();
    render(<AuthScreen auth={auth} onSignedIn={onSignedIn} />);
    type(/^E-mail$/, 'moi@example.fr');
    type(/^Mot de passe$/, 'secret123');
    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    await waitFor(() => expect(onSignedIn).toHaveBeenCalledWith({ id: 'u1', email: 'moi@example.fr' }));
    expect(auth.signIn).toHaveBeenCalledWith('moi@example.fr', 'secret123');
  });

  it('offers to reset a wrong password', async () => {
    const auth = fakeAuth({ signIn: vi.fn(async () => ({ ok: false as const, message: 'E-mail ou mot de passe incorrect.', wrongPassword: true })) });
    render(<AuthScreen auth={auth} onSignedIn={vi.fn()} />);
    type(/^E-mail$/, 'moi@example.fr');
    type(/^Mot de passe$/, 'faux1234');
    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    fireEvent.click(await screen.findByRole('button', { name: 'le réinitialiser' }));
    await screen.findByText(/E-mail envoyé à moi@example.fr/);
    expect(auth.sendReset).toHaveBeenCalledWith('moi@example.fr');
  });

  it('creates an account and asks to click the link of the e-mail', async () => {
    const auth = fakeAuth();
    render(<AuthScreen auth={auth} onSignedIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Créer un compte' }));
    type(/^E-mail$/, 'ami@example.fr');
    type(/^Mot de passe$/, 'secret123');
    type(/^Confirmer le mot de passe$/, 'autre123');
    fireEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('pas identiques');
    type(/^Confirmer le mot de passe$/, 'secret123');
    fireEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));
    await screen.findByText(/Clique sur le lien qu’il contient pour activer ton compte/);
    expect(auth.signUp).toHaveBeenCalledWith('ami@example.fr', 'secret123');
  });

  it('saves the new password after the link of the e-mail', async () => {
    const auth = fakeAuth();
    const onSignedIn = vi.fn();
    render(<AuthScreen auth={auth} onSignedIn={onSignedIn} initialMode="new-password" />);
    type(/^Nouveau mot de passe$/, 'nouveau1');
    type(/^Confirmer le mot de passe$/, 'nouveau1');
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));
    await waitFor(() => expect(onSignedIn).toHaveBeenCalled());
    expect(auth.setPassword).toHaveBeenCalledWith('nouveau1');
  });
});
