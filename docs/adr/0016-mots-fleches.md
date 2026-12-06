# 0016. Mots fléchés : une grille calculée sur le serveur

- Status: accepted (réponse en un seul essai remplacée par l'ADR 0020)
- Date: 2026-12-07

## Context

Les mini-jeux existants posent une question à la fois. Une grille de mots fléchés fait travailler plusieurs notions ensemble, et les lettres d'un mot trouvé aident à trouver les autres. Pour placer les mots, il faut connaître leurs lettres, donc les bonnes réponses. Or le navigateur ne doit jamais recevoir une bonne réponse avant que l'élève ait répondu (invariant de `docs/architecture.md`).

## Decision

- **Jeu** : « Mots fléchés » (`arrow-words`) est un jeu à saisie qui ne joue que les questions dont la réponse est un mot (`answerFormats: ["word"]`), à partir de 4 questions (`MIN_QUESTIONS_ARROW_WORDS`).
- **Grille** : le serveur la calcule au lancement de la partie (`buildCrossword`, `src/lib/game/crossword.ts`). Il part d'un mot long, puis ajoute chaque mot là où il croise le plus de mots, dans une grille d'au plus 12 × 12 cases et de 8 mots (`ARROW_WORDS_MAX_SIZE`, `ARROW_WORDS_MAX_WORDS`). Les mots qui ne croisent rien sont laissés de côté. L'ordre est tiré au hasard, donc chaque partie a sa grille. Seuls les mots placés entrent dans `runs.question_ids`.
- **Ce qui part au navigateur** : la taille de la grille et, pour chaque mot, sa case de départ, son sens, sa longueur et son numéro, jamais ses lettres. Le contrat de jeu reçoit cette grille par une nouvelle prop, `crossword`, absente pour les autres jeux.
- **Réponse** : l'élève remplit un mot puis le valide. Le serveur le note comme toute réponse tapée (sans casse ni accents), avec le même barème. Un mot n'a qu'un essai, car la clé unique de `answers` ne change pas. Après le verdict, ses lettres s'affichent : en vert si c'est juste, en rouge sinon. « Je ne sais pas » envoie un temps écoulé (ADR 0013) : le mot est révélé et compte comme une erreur.
- **Temps** : pas de chrono. La vitesse du cours (ADR 0015) ne s'applique pas à ce jeu.

## Alternatives considered

- Calculer la grille dans le navigateur : il faudrait y envoyer les réponses.
- Plusieurs essais par mot : il faudrait changer `record_answer` et la clé unique de `answers`. De plus, les lettres révélées des mots voisins rendraient l'essai suivant trop facile.
- De vraies cases de définition dans la grille : illisibles sur un téléphone avec des définitions de la longueur d'une question. La case de départ porte donc un numéro et une flèche, et les définitions sont listées sous la grille.

## Consequences

- La grille révèle la longueur de chaque mot et quelles lettres sont partagées entre deux mots, mais jamais les lettres elles-mêmes. C'est le principe même d'une grille.
- Comme pour Astéroïdes, les questions arrivent avec leurs choix. Le jeu ne les affiche pas, mais un élève qui inspecte la page pourrait les lire.
- Un cours sans assez de questions à réponse en un mot ne propose pas ce jeu. Le professeur peut choisir « surtout en un mot » à la génération.
- Le contrat des mini-jeux change : `GameProps` reçoit `crossword`, facultatif.
