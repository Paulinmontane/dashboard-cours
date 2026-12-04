# DESIGN.md — le design « Papier » (V3)

Refonte voulue par Paulin le 2026-12-03 : **noir et blanc crème, très clean**. Ce fichier est la règle de tout écran.
Les valeurs vivent dans `src/ui/tokens.ts` (seule source) ; Tailwind les lit par variables CSS (`--c-<nom>`).

## Principe

La hiérarchie vient de la **taille**, du **poids** et de l'**espace**, jamais de la couleur.
Un seul accent : **l'encre** (noir sur crème le jour, crème sur vrai noir le soir).

À ne jamais faire :
- dégradé, violet, néon, halo, lueur (`glow`), reflet ;
- effet qui suit la souris, carte qui se soulève, icône qui grossit ou glisse au survol ;
- chiffre qui défile, rebond, ressort (`spring`), cascade d'apparition ;
- couleur par matière (une matière se reconnaît à son nom, et au besoin à une icône fine) ;
- emoji dans l'interface ;
- couleur écrite en dur ailleurs que dans `tokens.ts`.

## Couleurs

| Rôle | Clair | Sombre | Classe |
|---|---|---|---|
| Fond de page | `#FAF8F5` crème | `#000000` vrai noir | `bg-background` |
| Carte | `#FFFFFF` | `#161513` | `bg-surface` |
| Creux (pistes, champs, onglets) | `#F2EFE9` | `#0D0C0B` | `bg-surface-sunken` |
| Filet | `#E7E2DA` | `#2A2825` | `border-border` |
| Encre (texte, accent) | `#1F1D1A` | `#F5F1EA` | `text-text`, `bg-primary` |
| Texte secondaire | `#6F6960` | `#A59F95` | `text-muted` |

Couleurs d'**état** seulement, jamais en décoration : `success` (fait), `warning` (bientôt), `danger` (en retard),
chacune avec sa version `-soft` pour un fond. Toutes les paires texte/fond sont testées (`tokens.test.ts`, 4,5:1).

Les matières gardent leur couleur dans les données (export, import, synchro), mais `subjectDisplay`
(`src/lib/color.ts`) les dessine toutes dans la même encre neutre.

## Typographie

- **Inter** auto-hébergée (`@fontsource-variable/inter`, fichier latin seul), poids **400 à 600** :
  `font-bold` et `font-extrabold` sont plafonnés à 600 dans `tokens.ts` (`fontWeights`).
- Échelle : `text-hero` (gros chiffres, 48 px), `text-display` (salut, 36 px), `text-title` (titre de page, 28 px),
  `text-heading` (titre de carte, 17 px), `text-sm` (texte), `text-caption` (12 px), `text-overline` (surtitre en capitales).
- Chiffres en **tabulaires** (`tabular-nums`) : dates, J-x, pourcentages, durées.

## Surfaces et espace

- Cartes : `Card` (papier blanc, rayon 18 px, ombre `0 1px 2px / 0 8px 24px` très légère, filet fin) ; en sombre, pas d'ombre,
  la carte se détache par sa teinte et son filet.
- Grille de 8 px ; 24 à 32 px entre les sections (`gap-6`, `gap-8`) ; une seule colonne sur téléphone.
- Cibles tactiles d'au moins 44 px sur téléphone.

## Mouvement

- 200 à 400 ms, courbe `cubic-bezier(0.22, 1, 0.36, 1)` (`calmTransition` dans `src/ui/motion.ts`), aucun rebond.
- Au survol : seules les **teintes** changent (fond, bordure, texte). Rien ne bouge, rien ne brille.
- Changement de page : simple fondu de 200 ms. Fenêtres : fondu et 8 px de montée.
- Seul l'**accueil « Bonjour Paulin »** est mis en scène (3 s maximum, passe au clic ou à une touche, fondu de 300 ms
  si le système demande de réduire les animations).
- `prefers-reduced-motion` est toujours respecté (`MotionConfig reducedMotion="user"`).

## Composants (`src/ui`)

| Composant | Usage |
|---|---|
| `Button` | `primary` (encre), `secondary` (papier), `ghost` (texte discret), `danger` (suppression) |
| `Card` | bloc de contenu ; `tone="accent"` = crème plus profond ; `interactive` = bordure qui fonce au survol |
| `Field` + `inputClass` | champ avec libellé, aide et erreur |
| `Segmented` | onglets / choix exclusif (ressenti, vue, thème) |
| `Badge` | pastille d'état (neutre, encre, fait, bientôt, en retard) |
| `ProgressBar` | barre fine statique, encre sur piste creuse |
| `AnimatedBars` | barres fines statiques (verticales ou horizontales) ; la barre du jour en encre pleine |
| `AnimatedRing` | anneau fin statique |
| `EmptyState` | icône fine, une phrase, l'action qui remplit |
| `ConfirmDialog`, `ChoiceDialog`, `FloatingPanel`, `ContextMenu` | fenêtres et menus, fondu doux |
| `ThemeSwitch` | Auto / Clair / Sombre (Auto par défaut, suit l'appareil) |

Les noms `Animated*` et `Pop` sont gardés pour ne casser aucun écran : ils ne s'animent plus.

## Thème

Clé à part `dashboard-cours:theme` (hors des données et des exports) : `auto`, `light` ou `dark`, **Auto par défaut**.
Le script de démarrage (`themeBootScript`) l'applique avant le premier affichage, sans flash.

## Vérifier

- Page cachée **`#/design`** : tous les composants dans le thème actuel, à regarder sur ordinateur et téléphone.
- Recherche dans le code : aucune occurrence de `gradient`, `violet`, `purple`, `spotlight`, `glow`, ni de code
  hexadécimal hors de `tokens.ts`, des icônes et des tests.
