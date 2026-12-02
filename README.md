# Dashboard Cours

Application web installable (PWA) pour organiser ses cours de Terminale : matières, fiches de révision,
échéances, emploi du temps et planning de révision calculé automatiquement.
Tout reste dans le navigateur : pas de compte, pas de serveur.

En ligne : https://paulinmontane.github.io/dashboard-cours/ (Chrome ou Edge → icône « Installer » dans la barre d'adresse).

## Les écrans

| Écran | À quoi il sert |
|---|---|
| **Aujourd'hui** | Révisions du jour à cocher, devoirs, prochaines échéances avec leur compte à rebours, alertes |
| **Agenda** | Vues jour, semaine, mois et liste : cours, sport, trajets, événements, devoirs, échéances et séances ; bilan du soir |
| **Planning** | Génère les séances de révision (passes à J-7, J-3 et J-1) sur ton temps libre ; signale le temps qui manque |
| **Échéances** | DS, compositions, oraux : date, importance, fiches concernées |
| **Matières** | Matières et coefficients ; pour chacune, ses fiches (Markdown) et le profil du prof |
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

**Sauvegarde** : Paramètres → « Exporter (JSON) ». Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.
Pour restaurer (nouvel ordinateur, cache vidé) : écran Importer → « Charger un fichier ».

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
