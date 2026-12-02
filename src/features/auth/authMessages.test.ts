import { describe, expect, it } from 'vitest';
import { authMessage, isWrongPassword } from './authMessages';

describe('authMessages', () => {
  it('recognises a wrong password', () => {
    expect(isWrongPassword({ code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe(true);
    expect(isWrongPassword({ message: 'Invalid login credentials' })).toBe(true);
    expect(isWrongPassword({ code: 'weak_password' })).toBe(false);
    expect(authMessage({ code: 'invalid_credentials' })).toBe('E-mail ou mot de passe incorrect.');
  });

  it('explains the usual refusals in French', () => {
    expect(authMessage({ code: 'weak_password', message: 'Password should be at least 6 characters' })).toMatch(/6 caractères/);
    expect(authMessage({ code: 'otp_expired', message: 'Token has expired or is invalid' })).toMatch(/Code incorrect/);
    expect(authMessage({ status: 429, message: 'email rate limit exceeded' })).toMatch(/Trop de demandes/);
    expect(authMessage({ code: 'email_not_confirmed' })).toMatch(/pas encore confirmée/);
    expect(authMessage(new TypeError('Failed to fetch'))).toMatch(/connexion internet/);
    expect(authMessage({ message: 'bizarre' })).toBe('Erreur : bizarre');
  });
});
