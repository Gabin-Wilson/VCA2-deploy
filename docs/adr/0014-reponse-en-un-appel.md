# 0014. Enregistrer une réponse en un seul appel à la base

- Status: accepted
- Date: 2026-12-07

## Context

Après chaque clic, l'élève attendait plusieurs centaines de millisecondes avant de savoir s'il avait juste. Mesuré côté serveur, `/api/play/answer` enchaînait quatre allers-retours vers Supabase (joueur, partie, question, puis `record_answer`, puis la fiche de la notion), chacun de 60 à 140 ms. Les lancer en parallèle a ramené la réponse de 350-400 ms à 120-240 ms, mais il restait au moins deux allers-retours successifs.

## Decision

- **Base** : la migration `20261207100000_submit_choice_answer.sql` ajoute la fonction `submit_choice_answer`. En un appel, elle vérifie le joueur (empreinte du jeton), la partie et la question, note le choix, enregistre la réponse par `record_answer` (inchangée, ses règles s'appliquent toujours) et renvoie le verdict avec la fiche de la notion. Elle n'est exécutable que par `service_role`.
- **Règles** : le barème reste en TypeScript. Le serveur passe les points d'une bonne réponse pour chaque difficulté, déjà ajustés au temps de réponse, la liste des jeux qui acceptent un choix et la limite d'erreurs de la Survie. La fonction ne fait que choisir la bonne valeur.
- **Serveur** : `submitAnswer` passe par cette fonction pour un choix ou un temps écoulé. Une réponse tapée garde le chemin d'avant (`submitAnswerInSteps`), car sa notation (nombres, mots sans accents) est en TypeScript.
- **Repli** : si la fonction n'existe pas encore (erreur PostgREST `PGRST202`), le serveur reprend le chemin d'avant. Le code peut donc partir avant la migration.

## Alternatives considered

- Garder les requêtes en parallèle seulement : deux allers-retours successifs au minimum, soit encore 120-240 ms.
- Déplacer tout le barème en SQL : les règles seraient écrites deux fois, en TypeScript pour les réponses tapées et en SQL pour les choix.
- Noter dans le navigateur : impossible, la bonne réponse ne doit pas y arriver avant la réponse de l'élève.

## Consequences

- Un choix ou un temps écoulé ne coûte plus qu'un aller-retour vers la base.
- Les refus (mauvais joueur, partie ou question inconnue, choix dans un jeu à saisie) sont rendus par la fonction et traduits en mêmes erreurs HTTP qu'avant.
- Toute évolution de la notation d'un choix touche deux endroits : `submit_choice_answer` et `submitAnswerInSteps`, gardé pour les réponses tapées et le repli.
- La migration est à appliquer après `20261207090000_timed_out_answers.sql`. Tant qu'elle ne l'est pas, tout fonctionne, plus lentement.
