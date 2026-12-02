// Right after signing in on the sign-in screen: link this browser to the account when it is safe to do it
// without asking (same rules as Paramètres → Compte en ligne, never overwriting data silently).
//   - account empty            → this browser's data is sent (first time, or nothing on either side);
//   - this browser empty       → the account's data is brought here;
//   - same data on both sides  → remembered as in sync;
//   - anything else            → left to Paramètres → Compte en ligne, where the person chooses.
import type { CloudBackend, CloudUser } from '../account/cloudBackend';
import { currentStatus, inspectAccount, receiveRemote, rememberInSync, sendLocal } from '../account/syncActions';

export type LinkOutcome = 'sent' | 'received' | 'in-sync' | 'linked' | 'choose' | 'error';

export async function linkAfterSignIn(backend: CloudBackend, user: CloudUser): Promise<LinkOutcome> {
  const inspected = await inspectAccount(backend);
  if (!inspected.ok) return 'error';
  const status = currentStatus(user, inspected.snapshot);
  if (status === 'empty' || status === 'first-upload') return (await sendLocal(backend, user, inspected.snapshot)).ok ? 'sent' : 'error';
  if (status === 'first-download') return (await receiveRemote(backend, user, inspected.snapshot)).ok ? 'received' : 'error';
  if (status === 'in-sync') {
    rememberInSync(user, inspected.snapshot);
    return 'in-sync';
  }
  if (status === 'local-ahead' || status === 'remote-ahead') return 'linked';
  return 'choose';
}
