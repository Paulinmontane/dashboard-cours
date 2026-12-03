// Thin icon of a subject (V3 design): a subject is recognized by its name and this icon, never by a color.
// Pure: the icon is guessed from the name, nothing is stored.
import {
  Atom,
  BookMarked,
  BookOpen,
  Calculator,
  Code,
  Dumbbell,
  Feather,
  FlaskConical,
  Globe,
  Infinity as InfinityIcon,
  Landmark,
  Languages,
  Leaf,
  Lightbulb,
  Mic,
  Microscope,
  Music,
  Palette,
  Scale,
  Sigma,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

/** Name patterns, most specific first (accents and case are ignored). */
const RULES: [RegExp, LucideIcon][] = [
  [/expert/, InfinityIcon],
  [/complementaire/, Calculator],
  [/math/, Sigma],
  [/physique|chimie/, Atom],
  [/svt|vie et de la terre|biologie/, Leaf],
  [/scientifique/, Microscope],
  [/philo/, Lightbulb],
  [/histoire|geo|hggsp/, Landmark],
  [/section|dnl/, Globe],
  [/anglais|espagnol|allemand|italien|langue|lv[abc12]|chinois|portugais|latin|grec/, Languages],
  [/emc|moral|civique/, Scale],
  [/eps|sport/, Dumbbell],
  [/oral/, Mic],
  [/religi|culture/, BookMarked],
  [/francais|litt|lettres/, Feather],
  [/ses|econom/, TrendingUp],
  [/nsi|informatique|numerique/, Code],
  [/musique/, Music],
  [/art|dessin|plastique/, Palette],
  [/labo|ece/, FlaskConical],
];

/** Lowercase, without accents. */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** The icon of a subject from its name; an open book when nothing matches. */
export function subjectIcon(name: string | undefined): LucideIcon {
  const folded = fold(name ?? '');
  return RULES.find(([pattern]) => pattern.test(folded))?.[1] ?? BookOpen;
}
