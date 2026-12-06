# 0019. Compte unique, favoris et accès à la création de cours

- Status: accepted
- Date: 2026-12-06

## Context

L'ADR 0008 distinguait le professeur (compte, code d'accès à l'inscription) de l'élève (pseudo, sans compte). Le produit veut un seul type de compte, sans mention « prof » dans l'interface, et un abonnement payant pour créer des cours viendra plus tard. Avec une inscription verrouillée par le code, un joueur ne pourrait pas avoir de compte, donc pas de favoris.

## Decision

- **Un seul type de compte.** L'interface ne parle plus de professeur. Jouer reste possible sans compte, avec un pseudo (ADR 0002) ; les favoris, « Mes cours » et la création demandent un compte. Les identifiants internes (`TEACHER_HOME_PATH`, `src/components/teacher/`) gardent leur nom : leur renommage viendra plus tard.
- **Routes.** `/prof` devient `/mes-cours`, `/prof/nouveau` devient `/mes-cours/nouveau`, `/prof/cours/[courseId]` devient `/mes-cours/[courseId]`. Les anciennes adresses redirigent en 308 (`next.config.ts`). L'en-tête ne garde que le logo, « Bibliothèque » et un menu de compte (Popover API native, sans dépendance).
- **Code d'accès déplacé.** `TEACHER_ACCESS_CODE` ne verrouille plus l'inscription : il débloque la création et la duplication de cours, une fois par compte, par la colonne `accounts.can_create_courses` (vraie pour les comptes existants). Sans code configuré, tout compte peut créer des cours. Le point de contrôle unique est `canCreateCourses(account)` : un futur abonnement n'aura qu'à positionner la colonne.
- **Favoris.** Table `course_favorites (account_id, course_id)`. Les actions et l'URL identifient un favori par le code de partage, jamais par l'identifiant du cours : les `course_id` des cours publiés fuient déjà par la lecture publique des scores, alors que le code de partage est la clé d'entrée publique. On ne met en favori qu'un cours publié ou le sien. La bibliothèque reçoit `p_account_id` et `p_favorites_only` et renvoie `is_favorite`.
- **Rattachement supprimé.** Un ancien cours sans propriétaire n'est plus rattachable à un compte ; il reste géré par son lien d'administration.
- **Avant la migration.** Migration `20261208090000_favorites_and_course_creation.sql`. Tant qu'elle n'est pas appliquée, le code se replie en refusant par défaut (`src/lib/supabase/missing-schema.ts`) : bibliothèque sans favoris ; création de cours permise seulement si aucun code n'est configuré, pour qu'un compte neuf ne contourne pas le code. Elle est à appliquer avant le déploiement ; en production, `TEACHER_ACCESS_CODE` doit être défini.
- **Limite connue.** Le code d'accès n'est pas limité en tentatives (comme à l'inscription avant ce changement) : un limiteur de débit est à ajouter plus tard.

## Alternatives considered

- Garder le code à l'inscription : empêche les joueurs d'avoir des favoris.
- Favoris par identifiant de cours : fuite d'identifiants déjà lisibles et plus facile à énumérer.
- Rattacher les anciens cours à l'inscription ou à la connexion : complexité et surface d'attaque (le jeton d'administration saisi) pour peu de cours concernés.
- Menu de compte en bibliothèque (Radix) : une dépendance de plus alors que la Popover API native suffit.

## Consequences

- L'ADR 0008 est amendé, pas remplacé : sessions, scrypt et propriétaires de cours restent en vigueur.
- Lier les joueurs à un compte demandera une colonne nullable sur `players`, sans rien réécrire ici.
- Les replis d'avant migration se retirent une fois les migrations appliquées partout.
- Sans `TEACHER_ACCESS_CODE` en production, tout compte peut créer des cours et consommer le budget de l'API Claude.
