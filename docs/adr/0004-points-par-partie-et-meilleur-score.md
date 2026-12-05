# 0004. Points par partie et meilleur score

- Status: accepted
- Date: 2026-12-05

## Context

Les élèves rejouent pour s'améliorer, sur trois mini-jeux. Le classement doit récompenser la réussite sans qu'une partie ratée ou un rejeu abaisse un score, et les points ne doivent pas pouvoir être inventés par le navigateur.

## Decision

Chaque partie (`runs`) a sa propre liste de questions (`runs.question_ids`). Le score d'un joueur dans un jeu est sa meilleure partie ; le score global est la somme de ses meilleurs scores par jeu. Une bonne réponse rapporte des points de base selon la difficulté (100, 200 ou 300) plus un bonus de vitesse allant jusqu'à 50 % de la base. Le serveur calcule les points et les enregistre de façon atomique par la fonction SQL `record_answer`, qui verrouille la partie, vérifie que la question en fait partie et, en survie, que des vies restent.

## Alternatives considered

- Cumul de tous les points de toutes les parties : récompense le temps passé plutôt que la maîtrise, et le classement dépend de qui rejoue le plus.
- Dernière partie seulement : un mauvais rejeu efface un bon score.
- Points calculés par le navigateur : triche triviale.
- Enregistrement par plusieurs requêtes depuis la route : deux réponses simultanées peuvent désynchroniser la partie et le score.

## Consequences

- Rejouer ne coûte rien : le score ne peut qu'augmenter.
- Les barèmes sont des constantes de `src/lib/config/game.ts`.
- Limite connue : le temps de réponse est déclaré par le navigateur ; le serveur le borne à la durée maximale d'une question, mais un tricheur peut toujours annoncer des réponses instantanées et obtenir le bonus de vitesse maximal. La base de chaque question reste fiable. Acceptable pour une démo ; un chronométrage serveur serait à ajouter pour un usage compétitif.
- Changer le barème ou la règle de meilleur score demande une nouvelle migration de `record_answer`.
