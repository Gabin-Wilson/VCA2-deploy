# Projet VCA2 : brief

Nom de travail : VCA2 (nom du dépôt). Le nom du produit reste à choisir.

## Contexte

- Événement : hackathon VCA #2 (Vibe Coding Arena), Lille.
- Track : Education of tomorrow. « Invente l'outil qui fait mieux apprendre, mieux s'orienter ou mieux se former, avec l'IA. »
- Équipe : 3 membres.
- Durée : 24 heures.

## Idée

Une plateforme en ligne où un professeur dépose les documents de son cours, où une IA en tire des questions à choix multiples, et où les élèves révisent ces questions à travers des mini-jeux, avec des classements en direct.

Le professeur gagne du temps (plus de quiz à écrire à la main). L'élève révise en jouant, sur des questions tirées de son vrai cours, avec une difficulté qui monte progressivement.

## Utilisateurs

- Le professeur : crée un cours, dépose ses documents, contrôle les questions, partage un lien, suit les classements.
- L'élève : ouvre le lien, choisit un pseudo, joue aux mini-jeux, se compare aux autres.

## Parcours

### Professeur

1. Je crée un cours et je dépose plusieurs documents (PDF, PowerPoint, Word, images, texte).
2. L'IA génère des questions QCM avec leurs réponses, chacune classée par difficulté.
3. Je relis les questions : je corrige, je supprime, je change la difficulté.
4. Je publie le cours et je reçois un lien (et un QR code) à donner aux élèves.
5. Je suis le classement en direct, par mini-jeu et global, sur un écran projetable.

### Élève

1. J'ouvre le lien du cours et je saisis un pseudo, sans créer de compte.
2. Je choisis un mini-jeu ; les questions arrivent des plus faciles aux plus difficiles.
3. Je vois mon score, ma place dans le classement du jeu et dans le classement global, mis à jour en direct.
4. Je rejoue ou je change de mini-jeu quand je veux.

## Périmètre

### Version hackathon

- Création d'un cours et dépôt de documents : PDF, texte collé, `.txt`, `.md`, PowerPoint, Word, images.
- Génération de QCM par l'IA, avec difficulté.
- Relecture et publication par le professeur.
- Lien d'accès élève, entrée par pseudo.
- Plusieurs mini-jeux qui présentent les mêmes questions sous des formes différentes.
- Déroulé progressif des questions selon leur difficulté.
- Classement par mini-jeu, classement global, mise à jour en direct.

### Bonus si le temps le permet

- Session synchrone lancée par le professeur (tout le monde joue en même temps).
- Statistiques pour le professeur : questions les plus ratées, notions à retravailler.
- Régénération ciblée de questions (par chapitre, par difficulté).

### Hors périmètre

- Comptes utilisateurs et authentification.
- Paiement, gestion de classes, intégration ENT ou LMS.
- Application mobile native.

## Mini-jeux

Les mini-jeux ne sont pas encore définis : l'équipe les choisit. Quel que soit le choix, chaque mini-jeu respecte le même contrat, pour pouvoir en ajouter un sans toucher au reste :

- il reçoit les questions du moteur commun, déjà ordonnées par difficulté ;
- il envoie chaque réponse de l'élève au serveur, qui la valide et calcule les points ;
- il ne connaît ni la base de données ni l'IA ;
- il tient dans un dossier, déclaré dans un registre.

Détails : `docs/architecture.md`.

## Questions générées par l'IA

- Format : un énoncé, 4 choix, une seule bonne réponse, une courte explication.
- Difficulté : 3 niveaux (facile, moyen, difficile), attribués par l'IA, modifiables par le professeur.
- La sortie du modèle suit un schéma strict, validé côté serveur avant enregistrement.

## Propositions de stack, classées

Critères : vitesse de mise en route à 3 sur 24 h, temps réel pour les classements, déploiement public simple, clé OpenAI gardée côté serveur.

| Rang | Stack | Points forts | Points faibles |
| --- | --- | --- | --- |
| 1 | Next.js (TypeScript) + Supabase + Vercel | Un seul langage, un seul dépôt. Supabase fournit Postgres, le temps réel et le stockage de fichiers. Déploiement Vercel en quelques minutes. Routes serveur pour garder la clé OpenAI secrète. | Limites des fonctions Vercel (taille de requête, durée) à contourner pour les gros documents. Règles d'accès Supabase à écrire. |
| 2 | React (Vite) + Convex | Base réactive : le temps réel est natif, aucun code WebSocket. Fonctions serveur TypeScript, stockage de fichiers inclus. | Outil à apprendre si personne ne le connaît. Moins de ressources en ligne. |
| 3 | React (Vite) + Node (Fastify ou Express) + Socket.IO + SQLite | Contrôle total du temps réel, idéal pour un mode synchrone. Aucun service tiers. | Serveur, salons, reconnexions et hébergement (Railway, Render) à écrire et à maintenir soi-même. |
| 4 | React (Vite) + FastAPI (Python) + WebSocket + Postgres | Confortable pour une équipe Python, bon écosystème pour lire les documents. | Deux langages, deux déploiements, types à dupliquer entre le front et le back. |

Choix retenu : rang 1, Next.js + Supabase + Vercel (`docs/adr/0001-stack-nextjs-supabase.md`).

Communs à toutes les options : SDK officiel OpenAI, validation de schéma avec Zod, Tailwind CSS pour le style. Un moteur de jeu 2D (Phaser par exemple) ne sera ajouté que si un mini-jeu de type arcade est retenu.

## Décisions prises (5 décembre 2026)

- Stack : Next.js + Supabase + Vercel. ADR 0001.
- Accès sans compte : lien d'administration secret pour le professeur, pseudo pour l'élève. ADR 0002.
- IA : API OpenAI, appelée uniquement côté serveur, avec la clé personnelle de Gabin. ADR 0003.
- Mode de jeu : libre, chacun à son rythme, classements en direct. Le mode synchrone est un bonus.
- Documents acceptés : PDF, texte collé, `.txt`, `.md`, PowerPoint, Word, images.

## Contraintes techniques

- Appels IA via l'API OpenAI, avec une clé personnelle : elle reste dans les variables d'environnement du serveur, jamais dans le navigateur ni dans git.
- Budget IA personnel : plafonner la taille des documents et le nombre de questions par génération (valeurs en configuration), poser une limite de dépense sur le compte OpenAI.
- Les élèves jouent surtout sur téléphone : interface pensée mobile d'abord.
- Une URL publique est nécessaire pour la démo.

## Hypothèses à confirmer

Posées pour avancer ; à corriger si l'équipe n'est pas d'accord.

- Le professeur relit et peut modifier les questions avant publication.
- 3 niveaux de difficulté, QCM à 4 choix avec une seule bonne réponse.
- Interface en français.
- Les points dépendent de la difficulté de la question et de la rapidité de la réponse.
- Le classement global additionne les points de tous les mini-jeux.
- Aucune donnée personnelle collectée : un pseudo suffit.

## Risques

- Qualité des questions générées (erreurs, questions hors cours) : relecture par le professeur, explication jointe à chaque réponse.
- Durée de génération sur de gros documents : écran d'attente, limites de taille, durée maximale des fonctions Vercel à vérifier.
- Coût de l'API sur une clé personnelle : limite de dépense et plafonds en configuration.
- Triche sur les classements : la bonne réponse et le calcul des points restent côté serveur.
- Réseau de la salle pendant la démo : cours de démonstration préchargé, vidéo de secours.
- Trop de mini-jeux, aucun fini : en terminer un de bout en bout avant d'en commencer un autre.

## Organisation suggérée sur 24 h

Proposition, à adapter.

- H0 à H2, ensemble : fondations (projet, base de données, déploiement), choix des mini-jeux, contrat commun figé.
- H2 à H18, en parallèle :
  - membre A : dépôt de documents, génération IA, espace professeur ;
  - membre B : moteur de jeu et mini-jeux ;
  - membre C : entrée élève, classements en direct, interface et déploiement.
- H10 : premier parcours complet (dépôt, génération, un mini-jeu, classement) sur l'URL publique.
- H18 à H22 : finitions, tests sur téléphones, cours de démonstration.
- H22 à H24 : gel du code, préparation du pitch et de la démo.

Les axes détaillés et leurs critères de fin : `docs/roadmap.md`.

## Questions ouvertes

- Quels mini-jeux, et combien pour la démo ?
- Nom du produit ?
- Critères du jury et livrables imposés (pitch, vidéo, durée de la démo) ?
- Quel modèle OpenAI (il doit lire les PDF et les images et produire une sortie structurée) ?
- Combien de questions générées par cours par défaut ?
- Les documents déposés sont-ils supprimés après la génération ?

## Liens

- Architecture : `docs/architecture.md`
- Roadmap : `docs/roadmap.md`
- Décisions : `docs/adr/`
- Contribuer : `CONTRIBUTING.md`
