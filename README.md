# Dashboard Cours

Application web installable (PWA) pour organiser ses cours de Terminale : matières, fiches de révision,
échéances, emploi du temps et planning de révision calculé automatiquement.
Tout reste dans le navigateur : pas de compte, pas de serveur.

En ligne : https://paulinmontane.github.io/dashboard-cours/ (Chrome ou Edge → icône « Installer » dans la barre d'adresse).

## Le design et l'accueil

Le site a un design « Papier » : noir et blanc crème, un seul accent (l'encre), aucune couleur par matière.
Le thème se règle dans **Paramètres → Apparence** : **Auto** (suit ton téléphone ou ton ordinateur), **Clair** ou **Sombre**.
Tu peux aussi y changer **ton prénom** : l'accueil dit « Bonjour Paulin » (ou le prénom que tu as choisi).
Sous « Prochain DS », une ligne discrète compte les jours avant le Bac et le Grand oral.

## Les écrans

| Écran | À quoi il sert |
|---|---|
| **Aujourd'hui** | Révisions du jour à cocher, devoirs, prochaines échéances avec leur compte à rebours, alertes |
| **Révisions** | Note tes fiches et tes chapitres révisés ; la **mémoire estimée** (en %) te dit ce qu'il vaut mieux revoir avant le DS |
| **Agenda** | Vues jour, semaine, mois et liste : cours, sport, trajets, événements, devoirs, échéances et séances ; bilan du soir |
| **Planning** | Génère les séances de révision (passes à J-7, J-3 et J-1) sur ton temps libre ; signale le temps qui manque |
| **Échéances** | DS, compositions, oraux : date, importance, fiches concernées |
| **Matières** | Matières et coefficients ; pour chacune, ses fiches (Markdown) et le profil du prof |
| **Moyennes** | Tes notes par matière et tes moyennes |
| **Importer** | Colle un bloc préparé par le chat Claude ou charge une sauvegarde, avec un aperçu avant d'appliquer |
| **Paramètres** | Sauvegarde, stockage (espace utilisé, copie de sécurité), calendrier scolaire et réglages du planning |

## Au quotidien

1. Le soir, dans le chat Claude, colle le **Contexte pour Claude** (écran Importer → « Copier le contexte »)
   et demande tes fiches ou tes échéances. La consigne à donner au chat et les prompts à copier sont dans
   [`docs/prompts-et-consignes`](docs/prompts-et-consignes/README.md).
2. Colle la réponse dans **Importer**, vérifie l'aperçu, puis « Appliquer l'import ».
3. Clique sur « Régénérer le planning » : tes révisions sont placées sur ton temps libre.
4. Coche les séances faites dans **Aujourd'hui**. Quand tu maîtrises une fiche, passe-la en « Maîtrisée » :
   ses prochaines séances seront plus courtes.

**Aller vite** : appuie sur **Ctrl + K** (**Cmd + K** sur Mac) ou clique sur la loupe pour ouvrir la recherche.
Tape quelques lettres (sans accents si tu veux) : pages, actions (« Noter une révision », « Ajouter un DS », « Ajouter une note », thème),
matières et chapitres. Flèches pour choisir, Entrée pour y aller, Échap pour fermer.

**Veille de DS** : la veille d'un DS, à partir de 17 h, l'accueil devient un écran calme avec le programme, ta mémoire estimée,
une check-list (fiche relue, calculatrice chargée, coucher raisonnable…) et un mot pour bien dormir.
« Voir le tableau de bord » le cache pour la soirée. Tu peux le désactiver dans Paramètres → Apparence.

**Sauvegarde** : Paramètres → « Exporter (JSON) ». Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.
Pour restaurer (nouvel ordinateur, cache vidé) : écran Importer → « Charger un fichier ».

## Tests

Les tests couvrent la palette Ctrl+K (recherche, clavier, souris), les comptes à rebours du Bac et du Grand oral,
l'écran de veille de DS (17 h, minuit, plusieurs DS, check-list, interrupteur) et le prénom des Paramètres : `npm run test`.

## Pour développer

Prérequis : Node.js 20 ou plus.

```bash
npm install
npm run dev      # serveur de développement
npm run test     # tests (Vitest)
npm run lint     # ESLint
npm run build    # version de production dans dist/
npm run preview  # sert dist/ en local
npm run icons    # régénère les icônes PWA
```

Hébergement : GitHub Pages, déployé automatiquement à chaque push sur `main` par `.github/workflows/deploy.yml`
(`npm ci`, tests, puis `npm run build` avec `GITHUB_PAGES=true`, dossier `dist`).
Mise en production : branche de travail, pull request, sauvegarde depuis le site, puis merge sur `main`
([conception §8.4](docs/conception.md)). Chaque `localhost` a son propre stockage, vide.

## Documentation

- [`docs/conception-resume.md`](docs/conception-resume.md) : le résumé à lire au début de chaque session de travail.
- [`docs/conception.md`](docs/conception.md) : le dossier de conception complet (état du projet, architecture, règles, phase 2, feuille de route).
- [`docs/SPEC.md`](docs/SPEC.md) : la spécification historique de la v1.
- [`docs/prompts-et-consignes`](docs/prompts-et-consignes/README.md) : le guide d'utilisation (consigne du Projet Claude, prompts du soir, transfert PC ↔ téléphone, premier remplissage).
- [`docs/examples/README.md`](docs/examples/README.md) : le format d'import et ses exemples.
- [`docs/journal-finitions-v1.md`](docs/journal-finitions-v1.md) : le détail des finitions de la V1.
- [`CLAUDE.md`](CLAUDE.md) : les consignes de travail pour Claude Code.

## Comptes en ligne et page Admin

- Service : projet Supabase **dashboard-cours** (région Paris), séparé des autres projets.
  Scripts SQL dans [`docs/supabase`](docs/supabase) : 001 données, 002 fichiers des copies, 003 journal de Claude, 004 admin.
- Écran de connexion à l'ouverture (e-mail + mot de passe, comme la Cinétech) : créer un compte, mot de passe oublié
  (lien par e-mail). E-mails envoyés par le service par défaut de Supabase (pas de Brevo). Inscriptions ouvertes. Chaque compte est strictement privé (règles RLS) :
  aucun partage entre comptes, et un admin ne voit que la taille des données, jamais leur contenu.
- **Page Admin** : `#/admin` (lien dans Paramètres pour un compte admin). Vue d'ensemble, comptes (taille des données
  seulement, jamais leur contenu), ajout d'un compte, rendre admin, déconnecter, bloquer, supprimer, journal des admins.
  Le propriétaire (admin « permanent ») ne peut pas être modifié ; seul lui gère les admins.

## Crédits

Projet créé à l'origine par Romain (V1 à V2.7), repris et maintenu par Paulin Montane depuis novembre 2026.
Les journaux de `docs/` retracent l'historique des versions de Romain.
