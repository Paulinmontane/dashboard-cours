import { describe, expect, it } from 'vitest';
import type { AdminAccount } from '../account/cloudBackend';
import { actionsFor, answerText, dataSummary, formatKb, logActionText, needsConfirmation } from './adminView';

const account = (over: Partial<AdminAccount> = {}): AdminAccount => ({
  id: 'u2',
  email: 'ami@example.com',
  createdOn: '2026-12-02',
  lastSignIn: null,
  banned: false,
  admin: false,
  permanent: false,
  revision: null,
  dataUpdatedAt: null,
  dataKb: null,
  versionsKept: 0,
  files: 0,
  claudeChanges: 0,
  ...over,
});

describe('adminView', () => {
  it('translates the server answers', () => {
    expect(answerText('ok')).toBe('C’est fait.');
    expect(answerText('existe_deja')).toMatch(/existe déjà/);
    expect(answerText('bizarre')).toMatch(/bizarre/);
  });

  it('offers no action on the owner nor on oneself', () => {
    const owner = { id: 'u1', permanent: true };
    expect(actionsFor(account({ permanent: true, admin: true }), owner)).toEqual([]);
    expect(actionsFor(account({ id: 'u1' }), owner)).toEqual([]);
  });

  it('lets only the owner manage admins', () => {
    expect(actionsFor(account(), { id: 'u1', permanent: true })).toEqual(['donner_admin', 'deconnecter', 'bannir', 'supprimer']);
    expect(actionsFor(account({ admin: true }), { id: 'u1', permanent: true })[0]).toBe('retirer_admin');
    expect(actionsFor(account(), { id: 'u3', permanent: false })).toEqual(['deconnecter', 'bannir', 'supprimer']);
    expect(actionsFor(account({ admin: true }), { id: 'u3', permanent: false })).toEqual([]);
    expect(actionsFor(account({ banned: true }), { id: 'u3', permanent: false })).toContain('debannir');
  });

  it('asks before deleting or blocking', () => {
    expect(needsConfirmation('supprimer')).toBe(true);
    expect(needsConfirmation('bannir')).toBe(true);
    expect(needsConfirmation('deconnecter')).toBe(false);
  });

  it('formats sizes and summaries', () => {
    expect(formatKb(null)).toBe('—');
    expect(formatKb(850)).toBe('850 Ko');
    expect(formatKb(1536)).toBe('1,5 Mo');
    expect(dataSummary(account())).toBe('Aucune donnée envoyée');
    expect(dataSummary(account({ revision: 3, dataKb: 12, files: 2, claudeChanges: 1 }))).toBe('12 Ko · version 3 · 2 fichiers · 1 modif. par Claude');
    expect(logActionText('creer_compte')).toBe('a créé le compte');
    expect(logActionText('bannir')).toBe('bloquer');
  });
});
