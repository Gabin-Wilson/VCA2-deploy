# 0013. Révéler la bonne réponse quand le temps est écoulé

- Status: accepted
- Date: 2026-12-07

## Context

Quand le temps d'une question s'écoule (un astéroïde touche la base, « Temps écoulé » en Quiz chrono et en Survie, « Trop tard » dans Réponses qui tombent), le jeu n'envoyait rien au serveur. Il ne pouvait donc afficher ni la bonne réponse ni son explication : le navigateur ne connaît la bonne réponse qu'après le verdict du serveur (invariant de `docs/architecture.md`). L'élève restait sans savoir ce qu'il fallait répondre, alors que c'est le moment où il en a le plus besoin.

## Decision

Le temps écoulé devient une réponse comme une autre :

- **Contrat** : `AnswerSubmission` accepte une troisième forme, `{ questionId, elapsedMs, timedOut: true }`, à côté du choix et de la réponse tapée. Un jeu chronométré l'envoie quand le temps s'écoule.
- **Serveur** : `/api/play/answer` l'accepte dans toute partie, la note fausse et à 0 point (`gradeTimeout`), l'enregistre par `record_answer` sans choix ni texte, puis renvoie le verdict habituel : bonne réponse, explication, fiche de la notion.
- **Base** : la migration `20261207090000_timed_out_answers.sql` remplace la contrainte `answers_choice_xor_typed` par `answers_choice_typed_or_timeout` : jamais un choix et un texte à la fois ; ni l'un ni l'autre seulement pour une réponse fausse à 0 point. `record_answer` ne change pas.
- **Jeux** : après un temps écoulé, la bonne réponse passe en vert et un bandeau la nomme, suivi de l'explication.

## Alternatives considered

- Une route qui révèle la réponse sans rien enregistrer : écartée, un élève pourrait lire la réponse puis répondre juste.
- Ne rien révéler (situation d'avant) : l'élève n'apprend rien de la question manquée.
- Une colonne `timed_out` dédiée : inutile, une réponse sans choix ni texte suffit à la reconnaître.

## Consequences

- Une question n'a toujours qu'une réponse par partie (clé unique) : le temps écoulé l'épuise, on ne peut plus y répondre ensuite.
- Un temps écoulé compte comme une erreur : il apparaît dans « Réviser mes erreurs » et, en Survie, le serveur le compte aussi dans les vies perdues.
- La migration est à appliquer sur chaque base Supabase avant de déployer ce code : sans elle, l'enregistrement d'un temps écoulé échoue et le jeu garde l'ancien écran sans réponse.
