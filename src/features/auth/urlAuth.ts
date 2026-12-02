// Read once, when the app starts and before the online client uses it: did this page open from the link of a
// « mot de passe oublié » e-mail (`#access_token=…&type=recovery`)? Then the app asks for the new password.
function readType(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.hash.replace(/^#\/?/, '')).get('type');
}

export const arrivedFromRecoveryLink = readType() === 'recovery';
