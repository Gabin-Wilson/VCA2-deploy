# 0018. Difficulté de 0 à 10

- Status: accepted
- Date: 2026-12-06

## Context

La difficulté n'avait que trois valeurs (1, 2, 3 : Facile, Moyen, Difficile, ADR 0015). C'est peu pour régler finement une partie, et l'élève ne pouvait que cocher des niveaux isolés. Le barème de points suivait la même échelle.

## Decision

- **Échelle** : `questions.difficulty` va de 0 à 10 (`DIFFICULTY_MIN`, `DIFFICULTY_MAX` dans `src/lib/config/game.ts`), pour l'IA comme pour les questions ajoutées à la main (niveau 5 par défaut). Le prompt ancre la rubrique sur 0, 5 et 10 et répartit les questions sur des niveaux espacés.
- **Bandes** : 0 à 3 « Facile » (`success`), 4 à 6 « Moyen » (`warning`), 7 à 10 « Difficile » (`danger`). Le badge affiche « Niv. n » au ton de sa bande ; la liste des questions est groupée par bande.
- **Points** : `POINTS_BASE + POINTS_PER_LEVEL × niveau`, soit 100 + 20 × niveau : 100 points au niveau 0, 300 au niveau 10. Le bonus de rapidité ne change pas (ADR 0004, ADR 0015).
- **Choix de l'élève** : un curseur à deux poignées (deux `<input type="range">` natifs superposés, seule la poignée capte le pointeur) émet la liste continue des niveaux. Le contrat réseau ne change pas de forme : `difficulties` reste une liste d'entiers, de 0 à 10 (`/api/play/runs`, `/api/admin/generate`). La clé de stockage devient `vca2:levels-v2:<code>`, les anciens choix (1 à 3) étant sans objet.
- **Migration** `20261208100000_difficulty_scale.sql` : remplace la contrainte par `between 0 and 10`, convertit les questions existantes (1, 2, 3 deviennent 2, 5, 8) et recrée `submit_choice_answer`. Son paramètre de barème est renommé `p_points_by_level` : 11 valeurs, lues à l'indice `difficulty + 1`.
- **Ancienne signature** : une base et un code qui ne sont pas au même niveau ne notent jamais de travers. L'appel à un nom de paramètre inconnu échoue en `PGRST202`, ce qui déclenche le repli de l'ADR 0014 (notation puis `record_answer`).
- **Ordre de déploiement** : appliquer la migration en même temps que le code. Avant elle, l'ancienne contrainte refuse les niveaux hors 1 à 3, et les réponses sont notées par le repli.

## Alternatives considered

- Garder trois niveaux et ajouter des points seulement : ne règle pas la finesse du choix de l'élève.
- Remplacer la liste `difficulties` par `{ min, max }` sur le réseau : une route et un client de plus à changer pour un gain nul, la liste continue suffit.
- Deux curseurs séparés (« Niveau min », « Niveau max ») : plus simples, mais moins lisibles qu'une seule bande ; écartés à la demande du product owner. Le curseur à deux poignées reste natif, sans dépendance.

## Consequences

- Le contrat de données change de valeurs (`difficulties` de 0 à 10) : l'équipe en est prévenue.
- Le seed et les questions factices sont réétalonnés sur 0 à 10.
- Un élève qui ne joue que les hauts niveaux marque plus de points par question, comme avant.
- Le repli de l'ADR 0014 se retire une fois la migration appliquée partout.
