# 0010. Fiches de cours générées avec les questions

- Status: accepted
- Date: 2026-12-06

## Context

Après une mauvaise réponse, l'élève ne voit qu'une explication d'une ou deux phrases. Il n'a nulle part où relire la notion qu'il ne maîtrise pas, ni de vue d'ensemble du cours. Le professeur a pourtant déposé ce cours : l'IA peut en tirer des fiches de révision en même temps que les QCM.

## Decision

Chaque génération produit, dans le **même appel** à l'API Claude et la même sortie structurée :

- les questions, chacune rattachée à une **notion** (`lessonKey`) et accompagnée d'une explication par choix (`choiceExplanations`) ;
- de nouvelles notions (`lessons`) : titre, résumé, points clés, exemple et piège fréquent, en champs de texte simples, sans Markdown ;
- une **synthèse** du cours (`overview`), seulement si le cours n'en a pas encore.

À la génération suivante, le modèle reçoit la liste des notions existantes (clés `E1`, `E2`…) pour les réutiliser au lieu de les réécrire. Les plafonds sont dans `src/lib/config/lessons.ts`.

En base (`20261206090000_course_lessons.sql`) : une table `lessons`, `questions.lesson_id` (clé étrangère composite avec `course_id`, donc toujours une notion du même cours, et vidée si la notion est supprimée), `questions.choice_explanations` et `courses.overview`. `fork_course` copie les notions et la synthèse.

Côté élève :

- la réponse du serveur (`AnswerResult`) porte la fiche de la question (`lesson`) et l'explication du choix fait (`choiceExplanation`), comme la bonne réponse, seulement après la réponse ;
- chaque mini-jeu affiche ces éléments par le composant partagé `AnswerFeedback`, qui ouvre la fiche dans un panneau sans quitter la partie ;
- l'écran de fin liste les notions « À revoir » ;
- le menu « Le cours » (`/c/[code]/cours`) affiche la synthèse et toutes les fiches, même sans pseudo ;
- « Réviser mes erreurs » (`/c/[code]/reviser`) rejoue, sans chrono ni points, les questions dont la dernière réponse du joueur était fausse. Ces parties (`game_id = 'review'`) n'entrent pas au classement : `record_answer` ne touche pas `scores` pour elles.

Le professeur relit, corrige, ajoute et supprime les fiches et la synthèse, et choisit la notion de chaque question.

## Alternatives considered

- Un mini-cours par question : beaucoup de texte répété pour 15 à 30 questions, plus cher et moins lisible.
- Un appel séparé « Générer le cours » : coûte une génération de plus et rompt le lien entre les questions et les fiches.
- Fiches en Markdown : demande une dépendance de rendu et ouvre un risque d'injection de HTML.
- Fiches visibles seulement après une erreur : le menu « Le cours » perd son intérêt pour réviser avant de jouer.

## Consequences

- Une génération écrit environ 30 à 40 % de texte en plus, dans la même limite de jetons ; elle ne consomme pas de génération supplémentaire.
- Le contrat des mini-jeux s'enrichit de deux champs dans `AnswerResult` (`lesson`, `choiceExplanation`). L'ajout est rétrocompatible, mais un nouveau jeu doit afficher `AnswerFeedback` pour en profiter.
- Un élève peut ouvrir le menu « Le cours » dans un autre onglet pendant une partie pour y chercher la réponse. C'est accepté : les fiches servent à réviser, et le chrono limite l'intérêt de la manœuvre.
- Les anciennes questions, sans notion ni explication par choix, restent jouables : le bouton de fiche ne s'affiche simplement pas.
