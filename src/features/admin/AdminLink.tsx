// Paramètres → « Admin »: shown only when the signed-in account is an administrator (asked to the server).
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Shield } from 'lucide-react';
import { Card } from '../../ui/Card';
import { loadCloudBackend } from '../account/cloudBackend';

export function AdminLink() {
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;
    loadCloudBackend()
      .then((backend) => {
        if (!active || !backend?.admin) return;
        const check = async () => {
          const user = await backend.getUser();
          const status = user ? await backend.admin!.status() : null;
          if (active) setAdmin(status?.ok === true && status.value.admin);
        };
        void check();
        stop = backend.onUserChange(() => void check());
      })
      .catch(() => undefined);
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  if (!admin) return null;
  return (
    <Card aria-labelledby="admin-link-title">
      <h2 id="admin-link-title" className="flex items-center gap-2 text-heading text-brand">
        <Shield size={20} aria-hidden="true" /> Admin
      </h2>
      <p className="mt-1 text-sm text-muted">
        Ton compte est administrateur.{' '}
        <Link to="/admin" className="font-semibold text-primary underline-offset-2 hover:underline">
          Ouvrir la page Admin
        </Link>{' '}
        : comptes, ajout d’un compte, journal.
      </p>
    </Card>
  );
}
