// Messages of the sign-in screen, in plain French (same wording as Paulin's other app). Pure, tested.

function parts(error: unknown): { code: string; text: string; status?: number } {
  const record = (typeof error === 'object' && error !== null ? error : {}) as Record<string, unknown>;
  const code = typeof record.code === 'string' ? record.code : typeof record.error_code === 'string' ? record.error_code : '';
  const text = [record.message, record.msg, record.error_description].filter((v): v is string => typeof v === 'string').join(' ');
  const status = typeof record.status === 'number' ? record.status : undefined;
  return { code, text: text || (error instanceof Error ? error.message : String(error ?? '')), status };
}

export function isWrongPassword(error: unknown): boolean {
  const { code, text } = parts(error);
  return code === 'invalid_credentials' || /invalid login credentials/i.test(text);
}

export function authMessage(error: unknown): string {
  const { code, text, status } = parts(error);
  if (isWrongPassword(error)) return 'E-mail ou mot de passe incorrect.';
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(text)) return 'Adresse pas encore confirmée : utilise le code reçu par e-mail (ou « Mot de passe oublié » pour en recevoir un nouveau).';
  if (code === 'weak_password' || /password should be|weak password/i.test(text)) return 'Mot de passe trop faible : au moins 6 caractères.';
  if (code === 'same_password' || /different from the old/i.test(text)) return 'Le nouveau mot de passe doit être différent de l’ancien.';
  if (code === 'otp_expired' || /token has expired|invalid.*otp|otp.*invalid/i.test(text)) return 'Code incorrect ou expiré. Vérifie le dernier e-mail reçu, ou demande un nouveau code.';
  if (code === 'signup_disabled' || /signups not allowed/i.test(text)) return 'Les inscriptions sont fermées pour le moment.';
  if (code === 'user_already_exists' || /already registered/i.test(text)) return 'Un compte existe déjà avec cette adresse. Connecte-toi, ou utilise « Mot de passe oublié ».';
  if (code === 'over_email_send_rate_limit' || status === 429 || /rate limit|security purposes/i.test(text)) return 'Trop de demandes. Attends une minute avant de réessayer.';
  if (code === 'user_banned' || /banned/i.test(text)) return 'Ce compte est bloqué.';
  if (/failed to fetch|network|load failed/i.test(text)) return 'Connexion impossible. Vérifie ta connexion internet.';
  return text ? `Erreur : ${text}` : 'Erreur inattendue. Réessaie.';
}
