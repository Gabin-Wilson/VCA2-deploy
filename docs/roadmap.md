# Roadmap

## Vision

Une plateforme en ligne où un professeur transforme ses documents de cours en QCM générés par l'IA, que ses élèves révisent à travers des mini-jeux à difficulté progressive, avec des classements en direct.
Elle sert le professeur, qui gagne du temps, et l'élève, qui apprend en jouant. Contexte et périmètre : `project.md`.

## Axes

### 1. Fondations

- Goal : un projet Next.js TypeScript outillé, relié à Supabase, déployé sur Vercel.
- Done when :
  - `npm run dev` affiche la page d'accueil ;
  - `npm run lint`, `npm run typecheck`, `npm run test` et `npm run build` passent ;
  - le module `src/lib/config` lit et valide les variables de `.env.example` au démarrage ;
  - le schéma initial de la base est une migration dans `supabase/migrations/` ;
  - un push sur `main` met à jour l'URL publique Vercel.
- Depends on : aucun.
- Status : in progress (projet outillé, configuration et migrations faits ; reste à les appliquer sur le projet Supabase réel et à déployer sur Vercel)

### 2. Génération IA des questions

- Goal : à partir des documents déposés, produire des QCM classés par difficulté et les enregistrer.
- Done when :
  - chaque format accepté (PDF, texte collé, `.txt`, `.md`, PowerPoint, Word, image) produit des questions à partir d'un fichier d'exemple ;
  - chaque question enregistrée a 4 choix, une bonne réponse, une explication et une difficulté de 0 à 10 (ADR 0018) ;
  - une sortie invalide du modèle est rejetée avec un message clair, sans planter ;
  - la clé de l'API Claude n'apparaît dans aucun fichier envoyé au navigateur ;
  - les plafonds de taille de document et de nombre de questions sont appliqués.
- Depends on : 1.
- Status : in progress (code fait ; à tester de bout en bout avec un vrai projet Supabase, une vraie clé de l'API Claude et des téléphones)

### 3. Espace professeur et lien d'accès

- Goal : le professeur crée un cours, contrôle les questions et partage un lien aux élèves.
- Done when :
  - créer un cours renvoie un lien d'administration secret ;
  - le professeur peut modifier, supprimer et reclasser une question ;
  - publier le cours affiche le lien élève et son QR code ;
  - sans le jeton d'administration, les pages du professeur sont refusées.
- Depends on : 1. Le parcours complet demande aussi 2 ; l'interface peut avancer avec des questions factices.
- Status : in progress (code fait ; à tester de bout en bout avec un vrai projet Supabase, une vraie clé de l'API Claude et des téléphones)

### 4. Moteur de jeu et mini-jeux

- Goal : l'élève rejoint un cours par pseudo et joue aux mini-jeux, qui partagent un moteur commun.
- Done when :
  - un élève rejoint via le lien et termine une partie de chaque mini-jeu sur téléphone ;
  - les questions arrivent des plus faciles aux plus difficiles ;
  - chaque réponse est validée et notée par le serveur ;
  - au moins 2 mini-jeux sont jouables ;
  - ajouter un mini-jeu ne demande qu'un dossier dans `src/games/` et une entrée au registre.
- Depends on : 1. Utilise des questions factices tant que 2 n'est pas terminé. Mini-jeux retenus, dans l'ordre : quiz chrono, survie, réponses qui tombent (`project.md`). Survie et réponses qui tombent ont été retirés depuis ; restent quiz chrono, astéroïdes et mots fléchés.
- Status : in progress (code fait ; à tester de bout en bout avec un vrai projet Supabase, une vraie clé de l'API Claude et des téléphones)

### 5. Classements live

- Goal : un classement par mini-jeu et un classement global, mis à jour en direct.
- Done when :
  - une réponse donnée dans un navigateur met à jour le classement ouvert dans un autre en moins de 2 secondes, sans rechargement ;
  - le classement global est la somme des points de tous les mini-jeux ;
  - le professeur dispose d'une vue de classement projetable.
- Depends on : 1, 4.
- Status : in progress (code fait ; à tester de bout en bout avec un vrai projet Supabase, une vraie clé de l'API Claude et des téléphones)

### 6. Release et démo

- Goal : une version publique stable et une démo prête pour le jury.
- Done when :
  - l'URL publique sert le parcours complet, du dépôt d'un document au classement ;
  - un cours de démonstration est préchargé ;
  - le parcours est testé sur 3 téléphones en même temps ;
  - une limite de dépense est posée sur le compte de l'API Claude ;
  - le pitch et un plan de secours (vidéo ou captures) sont prêts.
- Depends on : 2, 3, 4, 5.
- Status : planned (cours de démonstration `supabase/seed.sql` fait ; reste le déploiement, le test sur 3 téléphones, la limite de dépense de l'API Claude, le pitch et le plan de secours)

### 7. Comptes et bibliothèque

- Goal : un compte unique retrouve ses cours, ses favoris, partage les siens dans une bibliothèque publique et duplique ceux des autres ; la création de cours est ouverte par un code d'accès, futur point d'accroche d'un abonnement (ADR 0019).
- Done when :
  - un visiteur crée un compte, se connecte, se déconnecte par le menu de compte, et retrouve ses cours sur `/mes-cours` (les anciennes adresses `/prof` redirigent) ;
  - créer ou dupliquer un cours exige un compte ayant saisi le code d'accès, si `TEACHER_ACCESS_CODE` est défini ; l'inscription reste ouverte ;
  - un ancien cours sans propriétaire reste géré par son lien d'administration (le rattachement à un compte est supprimé) ;
  - un compte met un cours en favori (étoile), le retrouve dans « Mes cours » et filtre la bibliothèque dessus ;
  - un cours public et publié apparaît dans `/bibliotheque`, cherchable par titre, filtrable par matière et par niveau ;
  - un compte autorisé duplique un cours public en brouillon privé, questions comprises, sans appel à l'API Claude ;
  - un visiteur non connecté joue un cours de la bibliothèque mais ne peut pas le dupliquer.
- Depends on : 3.
- Status : in progress (code fait, migrations `20261205210000`, `20261208090000` et `20261208100000` testées sur un Postgres local ; reste à les appliquer sur le projet Supabase dans l'ordre du README, à définir `TEACHER_ACCESS_CODE` en production et à tester le parcours de bout en bout)

### 8. Fiches de cours et révision

- Goal : l'IA rédige, avec les questions, des fiches par notion et une synthèse du cours, que l'élève consulte après une erreur ou depuis un menu « Le cours », et l'élève rejoue ses erreurs (ADR 0010).
- Done when :
  - une génération enregistre des notions, rattache chaque question à une notion et rédige la synthèse d'un nouveau cours ;
  - une deuxième génération réutilise les notions existantes au lieu de les recréer ;
  - après une mauvaise réponse, l'élève lit l'explication de son choix et ouvre la fiche sans quitter la partie ;
  - l'écran de fin liste les notions à revoir ;
  - le menu « Le cours » affiche la synthèse et les fiches d'un cours publié, même sans pseudo ;
  - « Réviser mes erreurs » rejoue les questions ratées, sans points ni place au classement ;
  - le professeur modifie, ajoute et supprime les fiches et la synthèse, et choisit la notion de chaque question ;
  - la duplication d'un cours copie ses notions et sa synthèse.
- Depends on : 2, 4.
- Status : in progress (code fait, migration testée sur un Postgres local ; reste à appliquer la migration et le seed sur le projet Supabase et à tester avec une vraie génération)

### 9. Formats de réponse et mini-jeux à saisie

- Goal : détecter si la bonne réponse d'une question peut se taper, et proposer à chaque cours seulement les mini-jeux qu'il peut alimenter, dont un premier jeu à saisie (ADR 0012).
- Done when :
  - chaque question enregistrée reçoit un format (`number`, `word`, `phrase`) détecté par le code, y compris à l'ajout et à la modification par le professeur ;
  - le professeur oriente la génération (« Type de réponses visé ») et masque des jeux (« Jeux proposés aux élèves ») ;
  - un cours ne propose un jeu que s'il a assez de questions des formats du jeu, et le serveur le refuse sinon ;
  - Astéroïdes se joue sur téléphone, la réponse tapée est notée côté serveur et la bonne réponse n'arrive qu'avec le verdict ;
  - la migration `20261206120000_answer_formats.sql` est appliquée sur le Supabase de production.
- Depends on : 2, 4.
- Status : in progress (code fait ; reste à appliquer la migration sur le projet Supabase et à tester Astéroïdes sur téléphone avec une vraie génération). Étape suivante : un jeu de mots (par exemple des mots fléchés) sur le format `word`.
