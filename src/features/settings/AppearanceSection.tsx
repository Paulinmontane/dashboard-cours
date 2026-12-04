import { useState, type FormEvent } from 'react';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { inputClass } from '../../ui/styles';
import { ThemeSwitch } from '../../ui/ThemeToggle';
import { readFirstName, writeFirstName } from '../../lib/firstName';
import { resetGreetingOfVisit } from '../welcome/welcome';
import { readVeilleEnabled, writeVeilleEnabled } from '../veille/veille';

/** « Apparence »: theme, first name of the greeting, and the evening screen of a DS. All stay in this browser. */
export function AppearanceSection() {
  const [firstName, setFirstName] = useState(() => readFirstName());
  const [saved, setSaved] = useState(false);
  const [veille, setVeille] = useState(() => readVeilleEnabled());

  function saveName(event: FormEvent) {
    event.preventDefault();
    // An empty or invalid name goes back to Paulin; the field shows what was really kept.
    setFirstName(writeFirstName(firstName));
    // The header draws its greeting once per visit: ask for a new one with the new name.
    resetGreetingOfVisit();
    setSaved(true);
  }

  return (
    <Card aria-labelledby="appearance-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="appearance-title" className="text-heading text-brand">
            Apparence
          </h2>
          <p className="mt-1 text-sm text-muted">Thème, prénom et écran de veille. Ces choix restent dans ce navigateur et ne font pas partie des sauvegardes.</p>
        </div>
        <ThemeSwitch />
      </div>

      <form onSubmit={saveName} className="mt-5 flex flex-wrap items-end gap-3">
        <Field label="Ton prénom" htmlFor="first-name" hint="Pour l’accueil « Bonjour … ». Par défaut : Paulin." className="min-w-0 flex-1 basis-56">
          <input
            id="first-name"
            type="text"
            className={inputClass}
            value={firstName}
            maxLength={24}
            autoComplete="given-name"
            onChange={(event) => {
              setFirstName(event.target.value);
              setSaved(false);
            }}
          />
        </Field>
        <Button type="submit" variant="secondary">
          Enregistrer
        </Button>
        {saved && (
          <p className="basis-full text-caption text-muted" role="status">
            Prénom enregistré.
          </p>
        )}
      </form>

      <label className="mt-5 flex min-h-[44px] cursor-pointer items-start gap-3 rounded-control bg-surface-sunken p-3 text-sm">
        <input
          type="checkbox"
          role="switch"
          className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
          checked={veille}
          onChange={(event) => {
            writeVeilleEnabled(event.target.checked);
            setVeille(event.target.checked);
          }}
        />
        <span>
          <strong>Écran de veille de DS</strong>
          <span className="block text-muted">
            La veille d’un DS, à partir de 17 h, l’accueil devient un écran calme : le programme, une check-list et un mot pour bien dormir.
          </span>
        </span>
      </label>
    </Card>
  );
}
