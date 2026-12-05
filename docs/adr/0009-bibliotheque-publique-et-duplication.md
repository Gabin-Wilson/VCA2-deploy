# 0009. Bibliothèque de cours publics et duplication

- Status: accepted
- Date: 2026-12-05

## Context

Chaque cours n'est accessible que par son lien ou son code de partage. Un professeur qui veut un quiz sur un sujet déjà traité par un collègue doit tout régénérer, ce qui prend du temps et consomme le budget de l'API Claude. Les plateformes de quiz en classe montrent l'intérêt d'un catalogue partagé où l'on joue et où l'on réutilise les quiz des autres.

## Decision

Un cours a une visibilité : `private` (par défaut, accès par lien ou code, comme avant) ou `public`. Un cours public et publié apparaît dans la bibliothèque `/bibliotheque`, avec sa matière, son niveau, sa description, son auteur et ses compteurs (questions, joueurs, duplications). On y cherche par titre, on filtre par matière et par niveau, on trie par popularité ou par date.

Depuis la bibliothèque :

- tout le monde peut jouer, par le lien élève habituel ;
- un professeur connecté peut dupliquer le cours, si l'auteur l'autorise (`allow_remix`, autorisé par défaut). La copie est un nouveau cours privé, en brouillon, qui lui appartient, avec les questions mais sans documents, joueurs ni scores, et sans génération IA consommée (`fork_course`, en une transaction).

Seul le propriétaire d'un cours (ADR 0008) règle sa visibilité ; un cours public exige une matière et un niveau (contrainte `courses_public_needs_listing`). Les listes de matières et de niveaux vivent dans `src/lib/config/library.ts`, la base ne stocke que les clés. Le listage passe par `list_public_courses`, appelée côté serveur, qui ne renvoie ni l'empreinte du jeton d'administration ni l'e-mail de l'auteur.

## Alternatives considered

- Bibliothèque sans duplication, seulement pour jouer : moins de valeur pour les professeurs et pas d'économie sur le budget de l'API Claude.
- Copie des documents en plus des questions : utile pour régénérer, mais duplique des fichiers d'un autre professeur et coûte du stockage.
- Places de marché payantes : hors périmètre du brief.
- Duplication ouverte sans compte : un élève pourrait copier un cours pour en lire les bonnes réponses.

## Consequences

- Un professeur obtient un cours prêt à jouer sans aucun appel à l'API Claude.
- Dupliquer révèle les bonnes réponses au professeur qui copie : c'est voulu, mais c'est pourquoi la duplication exige un compte et que l'auteur peut la refuser. Si `TEACHER_ACCESS_CODE` n'est pas défini, n'importe qui peut créer un compte, donc lire les réponses des cours publics duplicables.
- Pas de modération : seuls des comptes professeurs publient, mais aucun signalement n'existe encore.
- Les compteurs sont calculés à chaque requête ; suffisant à l'échelle du hackathon, à dénormaliser si la bibliothèque grossit.
