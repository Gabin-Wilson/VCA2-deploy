# Contribuer

Règles courtes, pensées pour 3 personnes sur 24 heures.

## Installation

Voir « Démarrage rapide » dans `README.md`. Outils : Node.js 22 ou plus récent, npm.

## Travail en équipe

- `main` est toujours déployable : Vercel la met en ligne à chaque push.
- Branches courtes : `type/resume-court`, par exemple `feat/leaderboard-live`. Une branche vit quelques heures au plus.
- Commits : `[AUTEUR][TÂCHE] type (summary)`, par exemple `[G.WI][#12] feat (add question generation route)`, 72 caractères au plus. `AUTEUR` : initiale du prénom, un point, deux premières lettres du nom ; `TÂCHE` : numéro d'issue, ou `/` sans issue ; résumé en anglais, à l'impératif ; pas de ligne `Co-Authored-By`. Détail dans `AGENTS.md`.
- Pull requests petites et ciblées, description remplie depuis le modèle. Un coéquipier jette un œil dès que le code partagé est touché : `src/lib/`, schéma de base, contrat des mini-jeux.
- Récupérer `main` souvent pour éviter les conflits.
- Chacun reste dans sa zone (voir « Organisation sur 24 h » dans `project.md`) ; un changement dans la zone d'un autre se discute d'abord.

## Vérifications

Les scripts sont créés par l'axe 1 de `docs/roadmap.md`. Tous doivent passer avant une pull request :

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Style de code

- TypeScript strict. Formatage et lint par les outils installés à l'axe 1 ; leur configuration fait foi.
- Code, identifiants et commits en anglais. Interface et documentation en français.
- Aucune valeur en dur : réglages dans `src/lib/config`, variables d'environnement, jetons de thème Tailwind pour les styles. Secrets uniquement dans l'environnement.
- Fonctions et modules exportés documentés en TSDoc ; les commentaires en ligne expliquent le pourquoi.
- Réutiliser avant d'écrire : helpers du projet, bibliothèque standard, dépendances déjà installées.

## Documentation

- La documentation change dans la même pull request que le code.
- Une décision structurante donne un ADR dans `docs/adr/` (modèle : `docs/adr/0000-template.md`).
- Un changement de structure met à jour `docs/architecture.md`.
- Toute nouvelle variable d'environnement est ajoutée à `.env.example` et à `README.md`.
