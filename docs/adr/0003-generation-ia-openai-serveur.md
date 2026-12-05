# 0003. Génération des questions par l'API OpenAI, côté serveur

- Status: superseded by 0007
- Date: 2026-12-05

## Context

Les questions sont générées à partir de documents de cours de formats variés (PDF, PowerPoint, Word, images, texte). La contrainte du projet est d'utiliser l'API OpenAI avec la clé personnelle d'un membre de l'équipe : elle ne doit jamais fuiter, et son coût doit rester maîtrisé. Les questions générées alimentent directement les mini-jeux, donc leur format doit être fiable.

## Decision

L'API OpenAI est appelée uniquement depuis les routes serveur, avec le SDK officiel. Le modèle est choisi par la variable d'environnement `OPENAI_MODEL`. Il reçoit les PDF et les images tels quels, et le texte extrait des fichiers PowerPoint et Word. Il répond en sortie structurée, validée par un schéma avant enregistrement. Les questions restent en brouillon jusqu'à la publication par le professeur.

## Alternatives considered

- Appel depuis le navigateur : plus simple, mais expose la clé à tous les élèves.
- Réponse en texte libre analysée à la main : fragile, une réponse mal formée casserait les mini-jeux.
- Extraire tout le texte soi-même, y compris des PDF : plus de code, et perte des schémas et des images du cours.
- Modèle local ou autre fournisseur : écarté par la contrainte du projet.

## Consequences

- La clé reste secrète ; la changer se fait dans l'environnement, sans toucher au code.
- Changer de modèle ne demande aucune modification du code.
- Une bibliothèque d'extraction de texte pour PowerPoint et Word doit être choisie au plan de l'axe 2.
- Le coût dépend de la taille des documents : des plafonds en configuration et une limite de dépense sur le compte OpenAI sont nécessaires.
- La génération peut durer plusieurs dizaines de secondes : l'interface doit afficher une attente, et la durée maximale des fonctions Vercel doit être réglée.
- Le modèle peut se tromper : la relecture par le professeur fait partie du parcours.
