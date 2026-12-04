// Hidden page (#/design) that shows every piece of the design system, in the current theme, so the look can be
// checked on a real computer and a real phone. It reads nothing from the data and writes nothing.
import { useState } from 'react';
import { BookOpen, CalendarClock, Inbox, Plus } from 'lucide-react';
import { AnimatedBars } from '../../ui/AnimatedBars';
import { AnimatedRing } from '../../ui/AnimatedRing';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { EmptyState } from '../../ui/EmptyState';
import { Field } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { ProgressBar } from '../../ui/ProgressBar';
import { Segmented } from '../../ui/Segmented';
import { ThemeSwitch } from '../../ui/ThemeToggle';
import { inputClass } from '../../ui/styles';
import type { ColorName } from '../../ui/tokens';

const SWATCHES: { name: ColorName; label: string }[] = [
  { name: 'background', label: 'Fond' },
  { name: 'surface', label: 'Carte' },
  { name: 'surface-sunken', label: 'Creux' },
  { name: 'border', label: 'Filet' },
  { name: 'text', label: 'Encre' },
  { name: 'muted', label: 'Secondaire' },
  { name: 'success', label: 'Fait' },
  { name: 'warning', label: 'Bientôt' },
  { name: 'danger', label: 'En retard' },
];

const WEEK = [
  { label: 'L', title: 'Lundi', value: 45, valueLabel: '45 min' },
  { label: 'M', title: 'Mardi', value: 30, valueLabel: '30 min' },
  { label: 'M', title: 'Mercredi', value: 0, valueLabel: '0 min' },
  { label: 'J', title: 'Jeudi', value: 60, valueLabel: '1 h', highlight: true },
  { label: 'V', title: 'Vendredi', value: 0, valueLabel: '0 min' },
  { label: 'S', title: 'Samedi', value: 90, valueLabel: '1 h 30' },
  { label: 'D', title: 'Dimanche', value: 20, valueLabel: '20 min' },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4" aria-label={title}>
      <h2 className="text-overline uppercase text-muted">{title}</h2>
      {children}
    </section>
  );
}

export function DesignPage() {
  const [feel, setFeel] = useState<'facile' | 'moyen' | 'dur'>('moyen');
  const [dialog, setDialog] = useState(false);
  return (
    <>
      <PageHeader title="Design" subtitle="Page cachée : tout le design system, dans le thème actuel." actions={<ThemeSwitch />} />
      <div className="flex flex-col gap-10">
        <Section title="Couleurs">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
            {SWATCHES.map(({ name, label }) => (
              <div key={name} className="flex flex-col gap-2">
                <span className="h-14 rounded-control border border-border" style={{ backgroundColor: `rgb(var(--c-${name}))` }} />
                <span className="text-caption text-muted">{label}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Typographie">
          <Card className="flex flex-col gap-3">
            <p className="text-hero tabular-nums text-brand">J-4</p>
            <p className="text-display text-brand">Bonsoir Paulin</p>
            <p className="text-title text-brand">Titre de page</p>
            <p className="text-heading text-brand">Titre de carte</p>
            <p className="text-sm text-text">Texte courant : la hiérarchie vient de la taille, du poids et de l’espace, jamais de la couleur.</p>
            <p className="text-sm text-muted">Texte secondaire, plus discret.</p>
            <p className="text-overline uppercase text-muted">Surtitre</p>
            <p className="tabular-nums text-sm text-text">Chiffres tabulaires : 08:00 · 12,5 / 20 · 78 %</p>
          </Card>
        </Section>

        <Section title="Boutons">
          <div className="flex flex-wrap gap-3">
            <Button>
              <Plus size={16} aria-hidden="true" /> Principal
            </Button>
            <Button variant="secondary">Secondaire</Button>
            <Button variant="ghost">Discret</Button>
            <Button variant="danger">Supprimer</Button>
            <Button disabled>Désactivé</Button>
          </div>
        </Section>

        <Section title="Champs et onglets">
          <Card className="grid gap-4 sm:grid-cols-2">
            <Field label="Titre du chapitre" htmlFor="design-title" hint="Exemple : Suites et récurrence">
              <input id="design-title" className={inputClass} placeholder="Titre" />
            </Field>
            <Field label="Matière" htmlFor="design-subject">
              <select id="design-subject" className={inputClass} defaultValue="maths">
                <option value="maths">Mathématiques</option>
                <option value="pc">Physique-Chimie</option>
              </select>
            </Field>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <span className="text-sm font-medium text-text">Ressenti</span>
              <Segmented
                label="Ressenti"
                value={feel}
                onChange={setFeel}
                options={[
                  { value: 'facile', label: 'Facile' },
                  { value: 'moyen', label: 'Moyen' },
                  { value: 'dur', label: 'Dur' },
                ]}
              />
            </div>
          </Card>
        </Section>

        <Section title="Pastilles et cartes">
          <div className="flex flex-wrap gap-2">
            <Badge>Neutre</Badge>
            <Badge tone="primary">Encre</Badge>
            <Badge tone="success">Fait</Badge>
            <Badge tone="warning">Bientôt</Badge>
            <Badge tone="danger">En retard</Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <h3 className="text-heading text-brand">Carte</h3>
              <p className="mt-1 text-sm text-muted">Papier blanc sur crème, ombre légère.</p>
            </Card>
            <Card tone="accent">
              <h3 className="text-heading text-brand">Carte mise en avant</h3>
              <p className="mt-1 text-sm text-muted">Un crème plus profond, jamais une couleur.</p>
            </Card>
          </div>
        </Section>

        <Section title="Graphiques">
          <Card className="grid items-center gap-8 sm:grid-cols-[auto_1fr]">
            <AnimatedRing value={0.7} label="Mémoire moyenne : 70 %" size={120}>
              <span className="text-title tabular-nums text-brand">70 %</span>
              <span className="text-caption text-muted">mémoire</span>
            </AnimatedRing>
            <div className="flex flex-col gap-4">
              <AnimatedBars data={WEEK} label="Temps de révision par jour" height={96} />
              <ProgressBar value={0.7} label="Maths : 70 %" />
            </div>
          </Card>
          <Card>
            <AnimatedBars
              orientation="horizontal"
              label="Mémoire par matière"
              max={100}
              data={[
                { label: 'Maths', value: 70, valueLabel: '70 %' },
                { label: 'Physique', value: 40, valueLabel: '40 %' },
                { label: 'Philosophie', value: 85, valueLabel: '85 %' },
              ]}
            />
          </Card>
        </Section>

        <Section title="Fenêtre et état vide">
          <div>
            <Button variant="secondary" onClick={() => setDialog(true)}>
              <CalendarClock size={16} aria-hidden="true" /> Ouvrir une fenêtre
            </Button>
          </div>
          <EmptyState icon={Inbox} title="Rien pour l’instant." text="Un état vide calme : une icône fine, une phrase et l’action qui le remplit." action={<Button><BookOpen size={16} aria-hidden="true" /> Ajouter un chapitre</Button>} />
        </Section>
      </div>
      {dialog && (
        <ConfirmDialog
          title="Supprimer ce DS ?"
          message="La fenêtre apparaît par un fondu doux, sans rebond."
          onConfirm={() => setDialog(false)}
          onCancel={() => setDialog(false)}
        />
      )}
    </>
  );
}
