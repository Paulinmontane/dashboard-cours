// Texts of the admin page (route #/admin, docs/supabase/004-admin.sql): pure functions, tested.
import type { AdminAccount, AdminActionName } from '../account/cloudBackend';

/** Answers of admin_create_account and admin_action, in plain French. */
const ANSWERS: Record<string, string> = {
  ok: 'C’est fait.',
  pas_admin: 'Ce compte n’est pas administrateur.',
  email_invalide: 'Adresse e-mail invalide.',
  existe_deja: 'Un compte existe déjà avec cette adresse.',
  compte: 'Ce compte n’existe plus.',
  soi_meme: 'Impossible sur ton propre compte.',
  permanent: 'Le propriétaire ne peut pas être modifié.',
  reserve_proprietaire: 'Réservé au propriétaire.',
  action: 'Action inconnue.',
};

export function answerText(code: string): string {
  return ANSWERS[code] ?? `Réponse inattendue du serveur : ${code}`;
}

export const ACTION_LABELS: Record<AdminActionName, string> = {
  donner_admin: 'Rendre admin',
  retirer_admin: 'Retirer admin',
  bannir: 'Bloquer',
  debannir: 'Débloquer',
  deconnecter: 'Déconnecter',
  supprimer: 'Supprimer',
};

/** Words of the journal (admin_log.action), including account creation. */
export function logActionText(action: string): string {
  if (action === 'creer_compte') return 'a créé le compte';
  const label = ACTION_LABELS[action as AdminActionName];
  return label ? label.toLowerCase() : action;
}

/** The actions offered for an account, in display order (none for the owner or for oneself). */
export function actionsFor(account: AdminAccount, me: { id: string; permanent: boolean }): AdminActionName[] {
  if (account.permanent || account.id === me.id) return [];
  if (account.admin && !me.permanent) return [];
  const list: AdminActionName[] = [];
  if (me.permanent) list.push(account.admin ? 'retirer_admin' : 'donner_admin');
  list.push('deconnecter', account.banned ? 'debannir' : 'bannir', 'supprimer');
  return list;
}

/** Actions that ask for a confirmation first. */
export function needsConfirmation(action: AdminActionName): boolean {
  return action === 'supprimer' || action === 'bannir';
}

/** "850 Ko", "1,2 Mo". */
export function formatKb(kb: number | null): string {
  if (kb === null) return '—';
  if (kb < 1024) return `${kb} Ko`;
  return `${(kb / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
}

/** "Données : 12 Ko, version 34, sauvegardées le …" or "Aucune donnée envoyée". */
export function dataSummary(account: AdminAccount): string {
  if (account.revision === null) return 'Aucune donnée envoyée';
  const parts = [`${formatKb(account.dataKb)}`, `version ${account.revision}`];
  if (account.files) parts.push(`${account.files} fichier${account.files > 1 ? 's' : ''}`);
  if (account.claudeChanges) parts.push(`${account.claudeChanges} modif. par Claude`);
  return parts.join(' · ');
}
