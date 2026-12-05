# 0012. Formats de réponse et réponses tapées

- Status: accepted
- Date: 2026-12-06

## Context

Tous les mini-jeux posent la même question à choix multiple. Certains jeux sont plus naturels avec une réponse tapée (un nombre à saisir pour détruire un astéroïde), mais une réponse tapée n'a de sens que si elle est courte et sans ambiguïté : « 12 » ou « mitochondrie », pas une phrase. Il faut donc savoir, pour chaque question, si sa bonne réponse peut aussi se taper, sans doubler le travail du professeur ni fragiliser la notation côté serveur.

## Decision

Toute question reste un QCM à 4 choix et reçoit un **format de réponse** (`answer_format`) : `number`, `word` ou `phrase`.

- **Le format est détecté par le code, pas déclaré par le modèle** (`src/lib/game/answer-format.ts`, seuils dans `src/lib/config/answers.ts`), à partir des 4 choix. `number` : tous les choix sont un nombre nu (signe moins facultatif, chiffres, partie décimale facultative après une virgule ou un point). `word` : tous les choix sont un seul mot, lettres seulement (accents admis), de 2 à 15 lettres. Sinon `phrase`. Le format est recalculé à chaque écriture d'une question : génération, ajout et modification par le professeur.
- **Règle prudente pour les nombres** : une partie décimale d'exactement 3 chiffres est refusée, car `1,000` ressemble à un séparateur de milliers et la saisie serait ambiguë. Un nombre ambigu retombe en `phrase`, donc en choix seulement.
- **Réponse tapée notée côté serveur uniquement** (`gradeTypedAnswer`, `src/lib/play/grading.ts`) : les nombres sont comparés numériquement, les mots sans tenir compte de la casse ni des accents. La requête `/api/play/answer` accepte `{ questionId, elapsedMs, typed }` (40 caractères au plus) en plus de `{ choiceIndex }`. Le serveur ne l'accepte que d'un jeu dont l'entrée est `typed` et pour une question d'un format que ce jeu accepte. Elle est stockée dans `answers.typed_answer`, exclusif avec `choice_index`. La bonne réponse n'atteint toujours le navigateur que dans le verdict.
- **Contrat des mini-jeux** : `GAME_META` (`src/lib/config/game.ts`) donne à chaque jeu `answerFormats` (formats jouables), `minQuestions` (nombre minimal de questions compatibles) et `input` (`choice` ou `typed`). `GameDefinition` l'étend, pour que le serveur décide de la disponibilité sans importer de composant client.
- **Disponibilité par cours** (`src/lib/game/availability.ts`) : un cours propose un jeu s'il n'est pas désactivé par le professeur (`courses.disabled_games`) et s'il a au moins `minQuestions` questions des formats du jeu. La même règle sert la page du cours, `startRun` (409 sinon) et la section « Jeux proposés aux élèves » du professeur.
- **Génération guidée** : le professeur choisit un « Type de réponses visé » (mixte, surtout numériques, surtout en un mot) ; le prompt oriente le modèle en conséquence (`src/lib/generation/prompt.ts`), sans que le modèle ait à déclarer un format.
- Nouveau jeu `asteroids` (« Astéroïdes ») : réponses numériques tapées, au moins 3 questions numériques.
- Base (`20261206120000_answer_formats.sql`) : `questions.answer_format` (calculé pour l'existant par la même règle en SQL), `courses.disabled_games`, `answers.typed_answer` avec une contrainte d'exclusivité, et `record_answer` qui gagne un dernier paramètre `p_typed_answer text default null`. `fork_course` copie le format et les jeux masqués.

## Alternatives considered

- Des types de questions distincts (QCM, saisie numérique, saisie de mot), sans repli en QCM : un cours sans assez de questions saisissables ne pourrait plus alimenter les jeux à choix, et le modèle devrait produire des questions de nature différente selon le jeu visé.
- Format déclaré par le modèle dans la sortie structurée : le modèle se trompe (une « réponse numérique » avec une unité, un mot composé), et un format faux casserait un jeu en cours de partie. Le code, qui voit les choix, tranche de façon déterministe et testable.
- Notation de la saisie dans le navigateur : exposerait la bonne réponse avant la réponse de l'élève, contre l'invariant de `docs/architecture.md`.
- Accepter les décimales à 3 chiffres : `1,000` serait lu tantôt 1, tantôt 1000.

## Consequences

- Le contrat des mini-jeux change : tout nouveau jeu doit déclarer `answerFormats`, `minQuestions` et `input` dans `GAME_META`, sinon il ne compile pas. L'équipe doit en être prévenue (`AGENTS.md`).
- La migration `20261206120000_answer_formats.sql` s'applique à la main sur le Supabase de production (éditeur SQL). Elle est compatible avec le code déjà déployé : colonnes avec valeur par défaut, nouveau paramètre de `record_answer` facultatif.
- La règle de détection existe deux fois, en TypeScript et dans le remplissage SQL de la migration : toute évolution se fait aux deux endroits.
- Un cours dont aucune question n'est numérique ne propose pas Astéroïdes ; le professeur le voit et peut orienter la génération vers des réponses numériques.
- Les questions déjà enregistrées gardent un format `phrase` jusqu'à la migration, puis reçoivent leur vrai format.
- Un jeu de mots (par exemple des mots fléchés) pourra s'appuyer sur le format `word` sans nouvelle migration.
