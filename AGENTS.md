# AGENTS.md

Instructions pour les agents de code qui travaillent sur ce projet (Claude Code, Codex, Copilot, Cursor et autres). C'est la source unique des instructions pour agents : les fichiers propres à un outil, comme `CLAUDE.md`, ne font que pointer ici. Contributeurs humains : voir `CONTRIBUTING.md`.

## Projet

Plateforme web de révision par mini-jeux, construite en 24 heures par 3 personnes pour le hackathon VCA #2 (track Education of tomorrow). Un professeur dépose ses documents de cours, l'API Claude en tire des QCM classés par difficulté, les élèves rejoignent par un lien, jouent à des mini-jeux et se classent en direct. Contraintes principales : délai très court, clé de l'API Claude personnelle à protéger, usage sur téléphone. Brief : `project.md`. Roadmap : `docs/roadmap.md`.

## Commandes

`package.json` fait foi.

- Installer : `npm install`
- Lancer : `npm run dev`
- Tester : `npm run test`
- Lint et vérification du format : `npm run lint` ; formater : `npm run format`
- Types et build : `npm run typecheck` puis `npm run build`

## Structure

Structure cible, détaillée dans `docs/architecture.md`.

- `src/app/` : pages et routes serveur Next.js.
- `src/components/` : composants d'interface partagés.
- `src/games/` : un dossier par mini-jeu et le registre des jeux. Chaque jeu déclare ses besoins dans `GAME_META` (`src/lib/config/game.ts`) : `answerFormats`, `minQuestions`, `input`.
- `src/lib/` : configuration, clients Supabase et Claude (API Anthropic), génération, progression, points.
- `supabase/migrations/` : schéma de la base.
- `docs/` : architecture, roadmap, ADR.

## Conventions

- Next.js en TypeScript strict, Tailwind CSS, Supabase, Zod, npm (ADR 0001).
- Code, identifiants et commits en anglais. Interface et documentation en français.
- Message de commit : `[AUTEUR][TÂCHE] type (summary)`, 72 caractères au plus. Exemples : `[G.WI][#12] feat (add question generation route)`, `[G.WI][/] chore (update eslint config)`.
  - `AUTEUR` : première lettre du prénom, un point, puis les deux premières lettres du nom, en majuscules (Gabin Wilson donne `G.WI`). Un agent utilise le code de la personne pour qui il travaille.
  - `TÂCHE` : numéro de l'issue ou de la tâche (`#12`), ou `/` si le commit n'est lié à aucune.
  - `type` : `feat`, `fix`, `docs`, `chore`, `refactor`, `test` ou `style`.
  - `summary` : en anglais, à l'impératif, entre parenthèses, séparé du type par une espace.
  - Aucune ligne `Co-Authored-By` ni autre mention d'attribution dans le message, même quand un agent écrit le commit.
- Configuration : `src/lib/config`, alimenté par les variables d'environnement. Les secrets se lisent par `src/lib/config/server.ts`, jamais par `process.env` ailleurs. Aucune valeur en dur ; secrets uniquement dans l'environnement ; toute nouvelle clé va dans `.env.example` et `README.md`. Styles par les jetons de thème Tailwind.
- Réutiliser les helpers et dépendances existants avant d'écrire du code. Une nouvelle dépendance se décide au plan, pas en cours de route.
- Fonctions et modules exportés documentés en TSDoc ; les commentaires en ligne expliquent le pourquoi.
- La documentation change dans la même pull request que le code (`CONTRIBUTING.md`). Une décision structurante donne un ADR dans `docs/adr/`.
- Priorité au parcours complet : finir une fonctionnalité de bout en bout avant d'en commencer une autre.

## Limites

- Ne jamais committer de secret, ni `.env`. Ne jamais afficher ou journaliser la clé de l'API Claude ou la clé secrète Supabase.
- Ne jamais importer la clé de l'API Claude ou la clé secrète Supabase dans du code exécuté par le navigateur.
- Ne jamais écrire en base depuis le navigateur, ni envoyer la bonne réponse d'une question avant la réponse de l'élève (invariants de `docs/architecture.md`).
- Ne jamais modifier une migration déjà appliquée : en ajouter une nouvelle.
- Ne pas changer le contrat des mini-jeux ni le schéma de la base sans prévenir l'équipe.
- Ne pas committer le contenu de `.lbdev/`.
- Ne pas lancer d'appel réel à l'API Claude dans les tests automatiques : la clé est personnelle et payante.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
