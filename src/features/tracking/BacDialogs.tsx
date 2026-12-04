import { useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../ui/Button';
import { DialogFrame } from '../../ui/DialogFrame';
import { Field } from '../../ui/Field';
import { inputClass } from '../../ui/styles';
import { showToast } from '../../ui/toast';
import { useDismiss } from '../../ui/useDismiss';
import { todayLocal } from '../../lib/dates';
import { newId } from '../../lib/ids';
import { bacSettingsSchema, type BacSettings } from '../../lib/schemas';
import { useAppStore } from '../../store/useAppStore';
import { sortSubjects } from '../subjects/subjects';
import { effectiveLinks, linkKeys, schoolPeriods, withMark, type ResolvedLine } from './bac';
import { formatDecimal, parseDecimal } from './tracking';

const undoAction = { label: 'Annuler', run: () => useAppStore.getState().undo() };

/** « 14,5 » → 14.5; empty → null (no mark); anything else or over 20 → an error. */
function readMark(text: string): { ok: true; value: number | null } | { ok: false } {
  if (!text.trim()) return { ok: true, value: null };
  const value = parseDecimal(text);
  return value === null || value > 20 ? { ok: false } : { ok: true, value };
}

const HINTS: Record<ResolvedLine['group'], string> = {
  cc1: 'Ta moyenne annuelle de première, lue sur ton bulletin du 3e trimestre ou ton livret scolaire.',
  cc2: 'Laisse vide : ta moyenne de terminale est calculée avec tes notes. Tape-la seulement si tu la connais (bulletin de fin d’année).',
  anticipated: 'Ta note, lue sur ton relevé de notes des épreuves anticipées (juillet de la première).',
  final: 'Ta note une fois connue. Avant, une note supposée (ton objectif) remplace ta moyenne actuelle dans la projection.',
  option: 'Ta moyenne annuelle de l’option (en terminale, calculée avec tes notes si tu laisses vide).',
};

/** Types the known mark of one bac line, and the mark supposed for it until it is known (P2-M27). */
export function BacLineDialog({ line, onClose }: { line: ResolvedLine; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, onClose);
  const bac = useAppStore((s) => s.settings.bac);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const [known, setKnown] = useState(bac?.results?.[line.id] !== undefined ? formatDecimal(bac.results[line.id]!) : '');
  const [target, setTarget] = useState(bac?.targets?.[line.id] !== undefined ? formatDecimal(bac.targets[line.id]!) : '');
  const [error, setError] = useState<string>();

  function save(event: FormEvent) {
    event.preventDefault();
    const k = readMark(known);
    const t = readMark(target);
    if (!k.ok || !t.ok) return setError('Une note de 0 à 20, par exemple 14,5 (ou vide).');
    updateSettings({ bac: withMark(withMark(bac, 'results', line.id, k.value), 'targets', line.id, t.value) });
    showToast('Bac mis à jour', undoAction);
    onClose();
  }

  return createPortal(
    <DialogFrame ref={ref} labelledBy="bac-line-title" describedBy="bac-line-hint">
      <form onSubmit={save} className="-mx-1 flex max-h-[78vh] flex-col gap-4 overflow-y-auto px-1" noValidate>
        <div>
          <h2 id="bac-line-title" className="text-heading text-brand">
            {line.label}
          </h2>
          <p id="bac-line-hint" className="mt-1 text-sm text-muted">
            Coefficient {line.coef}. {HINTS[line.group]}
          </p>
        </div>
        <Field label="Note connue (sur 20)" htmlFor="bac-known">
          <input
            id="bac-known"
            inputMode="decimal"
            autoComplete="off"
            className={inputClass}
            value={known}
            placeholder="14,5"
            onChange={(e) => {
              setKnown(e.target.value);
              setError(undefined);
            }}
          />
        </Field>
        <Field label="Note supposée (objectif, facultatif)" htmlFor="bac-target" hint="Utilisée tant que la note n’est pas connue.">
          <input
            id="bac-target"
            inputMode="decimal"
            autoComplete="off"
            className={inputClass}
            value={target}
            placeholder="12"
            onChange={(e) => {
              setTarget(e.target.value);
              setError(undefined);
            }}
          />
        </Field>
        {error && (
          <p className="text-caption font-medium text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} className="min-h-[44px]">
            Annuler
          </Button>
          <Button type="submit" className="min-h-[44px]">
            Enregistrer
          </Button>
        </div>
      </form>
    </DialogFrame>,
    document.body,
  );
}

type Split = 'year' | 'semesters' | 'trimesters';
const EXPERTES = 'Maths expertes';

/** Periods of the year, dropped specialty, options and subjects linked to the bac (P2-M27). */
export function BacSettingsDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, onClose);
  const bac = useAppStore((s) => s.settings.bac);
  const subjects = sortSubjects(useAppStore((s) => s.subjects));
  const updateSettings = useAppStore((s) => s.updateSettings);
  const today = todayLocal();
  const current = schoolPeriods(bac?.periodEnds, today);
  const [split, setSplit] = useState<Split>(current.length === 3 ? 'trimesters' : current.length === 2 ? 'semesters' : 'year');
  const [ends, setEnds] = useState<string[]>(current.slice(0, -1).map((p) => p.end));
  const [dropped, setDropped] = useState(bac?.droppedSpecialty ?? '');
  const [options, setOptions] = useState(bac?.options ?? []);
  const [newOption, setNewOption] = useState('');
  const guessed = effectiveLinks(subjects, { ...(bac ?? {}), links: {} });
  const [links, setLinks] = useState<Record<string, string>>(() => effectiveLinks(subjects, bac));
  const [error, setError] = useState<string>();
  const count = split === 'trimesters' ? 2 : split === 'semesters' ? 1 : 0;

  function addOption(name: string, firstYear: boolean) {
    const trimmed = name.trim();
    if (!trimmed || options.length >= 3) return;
    setOptions([...options, { id: newId(trimmed), name: trimmed, firstYear, finalYear: true }]);
    setNewOption('');
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const periodEnds = ends.slice(0, count);
    if (periodEnds.some((d) => !d)) return setError('Indique la date de fin de chaque période (sauf la dernière).');
    if (periodEnds.length === 2 && periodEnds[0]! >= periodEnds[1]!) return setError('La fin du 1er trimestre doit être avant celle du 2e.');
    const optionKeys = new Set(options.map((o) => `opt-${o.id}`));
    // « Aucune » is kept as `none` (an id no subject has), so that no subject is guessed for it again.
    const keptLinks = Object.fromEntries(
      Object.entries(links)
        .filter(([key]) => !key.startsWith('opt-') || optionKeys.has(key))
        // Only choices: a subject still guessed stays guessed (a subject created later can then be found).
        .filter(([key, id]) => bac?.links?.[key] !== undefined || id !== (guessed[key] ?? ''))
        .map(([key, id]) => [key, id || 'none']),
    );
    const next: BacSettings = {
      ...(bac ?? {}),
      ...(periodEnds.length ? { periodEnds } : {}),
      ...(Object.keys(keptLinks).length ? { links: keptLinks } : {}),
      ...(options.length ? { options } : {}),
      ...(dropped.trim() ? { droppedSpecialty: dropped.trim() } : {}),
    };
    if (!periodEnds.length) delete next.periodEnds;
    if (!options.length) delete next.options;
    if (!dropped.trim()) delete next.droppedSpecialty;
    if (!Object.keys(keptLinks).length) delete next.links;
    const parsed = bacSettingsSchema.safeParse(next);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Réglages invalides.');
    updateSettings({ bac: parsed.data });
    showToast('Réglages du bac enregistrés', undoAction);
    onClose();
  }

  const keys = linkKeys({ ...(bac ?? {}), options });
  const periodNames = split === 'trimesters' ? ['Fin du 1er trimestre', 'Fin du 2e trimestre'] : ['Fin du 1er semestre'];

  return createPortal(
    <DialogFrame ref={ref} labelledBy="bac-settings-title" describedBy="bac-settings-hint">
      <form onSubmit={save} className="-mx-1 flex max-h-[78vh] flex-col gap-5 overflow-y-auto px-1" noValidate>
        <div>
          <h2 id="bac-settings-title" className="text-heading text-brand">
            Réglages du bac
          </h2>
          <p id="bac-settings-hint" className="mt-1 text-sm text-muted">
            Bac général, coefficients officiels de la session 2027. Tout se change plus tard.
          </p>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm font-semibold text-text">Périodes de l’année</legend>
          <select aria-label="Découpage de l’année" className={inputClass} value={split} onChange={(e) => setSplit(e.target.value as Split)}>
            <option value="trimesters">Trimestres</option>
            <option value="semesters">Semestres</option>
            <option value="year">Année entière</option>
          </select>
          {periodNames.slice(0, count).map((name, i) => (
            <Field key={name} label={name} htmlFor={`bac-end-${i}`}>
              <input
                id={`bac-end-${i}`}
                type="date"
                className={inputClass}
                value={ends[i] ?? ''}
                onChange={(e) => {
                  const next = [...ends];
                  next[i] = e.target.value;
                  setEnds(next);
                  setError(undefined);
                }}
              />
            </Field>
          ))}
        </fieldset>

        <Field label="Spécialité arrêtée en fin de première" htmlFor="bac-dropped" hint="Coefficient 8, ta moyenne annuelle de première.">
          <input id="bac-dropped" className={inputClass} value={dropped} maxLength={80} placeholder="SES, SVT…" onChange={(e) => setDropped(e.target.value)} />
        </Field>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-semibold text-text">Options (coefficient 2 par année suivie)</legend>
          {options.map((option, index) => (
            <div key={option.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-control border border-border px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 font-semibold">{option.name}</span>
              {(['firstYear', 'finalYear'] as const).map((year) => (
                <label key={year} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={option[year]}
                    onChange={(e) => setOptions(options.map((o, i) => (i === index ? { ...o, [year]: e.target.checked } : o)))}
                  />
                  {year === 'firstYear' ? 'Première' : 'Terminale'}
                </label>
              ))}
              <Button variant="ghost" aria-label={`Retirer l’option ${option.name}`} onClick={() => setOptions(options.filter((_, i) => i !== index))} className="min-h-11">
                <Trash2 size={16} aria-hidden="true" />
              </Button>
            </div>
          ))}
          {options.length < 3 && (
            <div className="flex flex-wrap gap-2">
              {!options.some((o) => o.name === EXPERTES) && (
                <Button variant="secondary" onClick={() => addOption(EXPERTES, false)} className="min-h-[44px]">
                  <Plus size={16} aria-hidden="true" /> {EXPERTES}
                </Button>
              )}
              <input
                aria-label="Nom d’une autre option"
                className={`${inputClass} min-w-0 flex-1`}
                value={newOption}
                maxLength={80}
                placeholder="Autre option"
                onChange={(e) => setNewOption(e.target.value)}
              />
              <Button variant="secondary" onClick={() => addOption(newOption, true)} disabled={!newOption.trim()} className="min-h-[44px]">
                Ajouter
              </Button>
            </div>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm font-semibold text-text">Tes matières pour le bac</legend>
          <p className="-mt-1 text-caption text-muted">Leurs notes de terminale font les moyennes. Devinées d’après leur nom : vérifie.</p>
          {keys.map(({ key, label }) => (
            <Field key={key} label={label} htmlFor={`bac-link-${key}`}>
              <select id={`bac-link-${key}`} className={inputClass} value={links[key] ?? ''} onChange={(e) => setLinks({ ...links, [key]: e.target.value })}>
                <option value="">Aucune</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </fieldset>

        {error && (
          <p className="text-caption font-medium text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} className="min-h-[44px]">
            Annuler
          </Button>
          <Button type="submit" className="min-h-[44px]">
            Enregistrer
          </Button>
        </div>
      </form>
    </DialogFrame>,
    document.body,
  );
}
