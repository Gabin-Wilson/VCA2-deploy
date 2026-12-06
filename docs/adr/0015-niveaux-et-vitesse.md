# 0015. Choisir les niveaux de difficulté et la vitesse des jeux

- Status: accepted, difficulty part superseded by 0018 (échelle de 0 à 10) ; la vitesse des jeux reste en vigueur
- Date: 2026-12-07

## Context

Les questions étaient toujours générées à parts égales entre Facile, Moyen et Difficile, et chaque partie mélangeait les trois niveaux. Le temps des jeux était fixe (15 secondes par question, chutes de 8 secondes). Un professeur veut pouvoir viser un niveau (révision de base, entraînement avant un contrôle), un élève veut pouvoir s'entraîner à son niveau, et une classe n'a pas toujours le même rythme.

## Decision

- **Génération** : le professeur coche un ou plusieurs niveaux dans le panneau de génération (`difficulties` dans `POST /api/admin/generate`, tous par défaut). Le prompt répartit les questions entre ces niveaux seulement et interdit les autres.
- **Partie** : l'élève coche les niveaux qu'il veut jouer sur la page du cours. Le choix reste dans le navigateur (`vca2:levels:<code>`) et part avec la demande de partie (`difficulties` dans `POST /api/play/runs`). Le serveur ne tire que des questions de ces niveaux, et refuse la partie (409) s'il n'y en a pas assez pour le jeu. « Réviser mes erreurs » ignore ce choix et rejoue toutes les erreurs.
- **Vitesse** : le professeur choisit la vitesse des jeux pour tout le cours : rapide (×0,6), moyen (×1), lent (×1,6) ou sans temps. Elle est stockée dans `courses.game_speed` (migration `20261207110000_game_speed.sql`, reprise par la duplication) et renvoyée avec la partie. Le moteur en tire les durées (`gameTiming`) et les passe aux jeux par une nouvelle prop du contrat, `timing`. Sans temps, rien ne s'écoule : pas de chrono en Quiz chrono et en Survie, les réponses tombent au rythme lent et attendent au sol, l'astéroïde descend puis reste à mi-hauteur.
- **Points** : le barème ne change pas. Le bonus de rapidité dépend toujours du temps de réponse réel, borné à 15 secondes.

## Alternatives considered

- Vitesse choisie par chaque élève : le classement deviendrait injuste, un élève sans chrono pouvant prendre tout son temps. La vitesse est donc la même pour toute la classe.
- Niveaux choisis seulement par le professeur à la génération : un élève ne pourrait pas s'entraîner sur les questions difficiles d'un cours qui mélange les niveaux.
- Bonus de rapidité proportionnel au temps du cours : il faudrait connaître la vitesse du cours avant de noter, donc une lecture de plus pour chaque réponse (ADR 0014).

## Consequences

- Le contrat des mini-jeux change : `GameProps` reçoit `timing`. Un jeu chronométré doit lire ses durées dedans et ne rien faire expirer quand `answerTimeLimitMs` vaut `null`.
- Un élève qui ne joue que les questions difficiles marque plus de points par question, comme le prévoit déjà le barème par difficulté.
- La migration est à appliquer avant que le professeur puisse changer la vitesse. Sans elle, les parties se jouent à la vitesse moyenne, et le formulaire de vitesse affiche que la base doit être mise à jour.
