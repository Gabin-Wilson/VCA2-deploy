# Architecture

Architecture du code de la branche `feat/mvp-full-flow` ; ce document est mis à jour dès que la structure réelle s'en écarte.

## Vue d'ensemble

Une application Next.js unique, déployée sur Vercel, sert les pages (professeur, bibliothèque, élève, classements) et les routes serveur. Supabase fournit la base Postgres, le stockage des documents et la diffusion temps réel des classements. Les routes serveur sont les seules à parler à l'API Claude et à écrire en base.

```mermaid
flowchart LR
  Prof[Navigateur professeur] -->|pages, actions| Next[Next.js sur Vercel]
  Eleve[Navigateur élève] -->|pages, réponses| Next
  Prof -->|dépôt direct des documents| Storage[(Supabase Storage)]
  Next -->|lit les documents| Storage
  Next -->|génère les QCM| Claude[API Claude]
  Next -->|lit et écrit| DB[(Supabase Postgres)]
  DB -->|Realtime : scores| Eleve
  DB -->|Realtime : scores| Prof
```

## Carte du code

- `src/app/` : pages et routes serveur. Dépend de tout le reste ; rien ne dépend de lui.
  - Pages : `/` (rejoindre, bibliothèque, espace professeur), `/inscription` et `/connexion` (compte professeur), `/prof` (« Mes cours », rattachement d'un ancien cours, déconnexion), `/prof/nouveau`, `/prof/cours/[courseId]` (cours du compte, avec ses réglages de bibliothèque), `/admin/[token]` (cours sans propriétaire, géré par son lien secret), `/bibliotheque` (recherche, filtres, jouer, dupliquer), `/c/[shareCode]` (pseudo, choix du jeu, menu du cours, révision des erreurs, classement), `/c/[shareCode]/jouer/[gameId]`, `/c/[shareCode]/cours` (synthèse et liste des notions) et `/c/[shareCode]/cours/[lessonId]` (une fiche), `/c/[shareCode]/cours/[lessonId]/fiche` et `/c/[shareCode]/cours/fiches` (fiches imprimables au format A4, une ou toutes avec une page de garde, enregistrées en PDF par l'impression du navigateur), `/c/[shareCode]/reviser` (« Réviser mes erreurs »), `/c/[shareCode]/classement` (vue projetable).
  - `/prof/cours/[courseId]` et `/admin/[token]` affichent le même composant, `src/app/admin/[token]/course-admin.tsx` (documents, génération, publication, liens, QR code, relecture des notions et des questions), avec une preuve d'accès différente (`AdminAccess`).
  - `src/app/api/admin/` : `documents` (POST URL de dépôt signée, PUT enregistrement, DELETE) et `generate`, protégées par l'en-tête `x-admin-token` ou par l'en-tête `x-course-id` et la session du propriétaire. Les actions de `/admin`, `/prof` et `/bibliotheque` (corrections de questions, création, rattachement, réglages de bibliothèque, duplication) revérifient l'accès à chaque appel.
  - `src/app/api/play/` : `join`, `runs`, `answer`.
- `src/components/` : composants d'interface partagés, `ui/` (briques), `teacher/`, `play/` (dont `answer-feedback.tsx`, affiché par chaque mini-jeu sous le verdict, et `review-game.tsx`, la révision des erreurs), `lessons/` (rendu d'une fiche, panneau de fiche), `leaderboard/`. Ne dépend ni de la base ni de l'IA.
- `src/games/` : un dossier par mini-jeu (`quiz-chrono`, `survival`, `falling-answers`, `asteroids`, `arrow-words`) et le registre `registry.ts`. Dépend seulement de `src/components/` et du contrat de jeu de `src/lib/game/`.
- `src/instrumentation.ts` : exécuté au démarrage du serveur, valide la configuration.
- `src/lib/` : ne dépend jamais de `src/app/` ni de `src/games/`.
  - `config/` : `env.ts` (schémas des variables), `server.ts` (secrets, serveur uniquement grâce à `server-only`), `public.ts` (variables `NEXT_PUBLIC_`), et un fichier de constantes métier par domaine : `access`, `accounts`, `storage`, `game` (dont `GAME_META`, les besoins de chaque jeu), `play`, `courses`, `leaderboard`, `generation`, `library`, `lessons`, `answers` (formats de réponse, voir ADR 0012).
  - `supabase/` : client serveur (clé secrète), client navigateur (clé publique, lecture et Realtime), types `Database`.
  - `security/tokens.ts` : jetons aléatoires et leur empreinte ; `security/passwords.ts` : hachage scrypt des mots de passe.
  - `accounts/` : schémas d'inscription et de connexion, service (comptes, sessions), `session.ts` (cookie de session, `getCurrentAccount`, `requireAccount`).
  - `courses/` : accès d'administration (`admin-access.ts` côté navigateur, `admin.ts` : jeton, propriétaire, rattachement), CRUD professeur, schémas, code d'accès professeur.
  - `library/` : schémas des filtres et des réglages de bibliothèque, service (listage, duplication, réglages).
  - `generation/` : documents vers entrée du modèle, prompt, schéma Zod de la sortie (questions, notions, synthèse), appel à l'API Claude (Messages, sortie structurée, en streaming), service (réserve d'une génération, enregistrement des notions puis des questions).
  - `lessons/` : types des notions, schémas des formulaires du professeur, service (lecture, ajout, modification, suppression, synthèse), `review.ts` (notions à revoir après une partie).
  - `play/` : schémas, notation (choix et réponses tapées), service (join, runs, answer), client d'API, stockage du joueur dans le navigateur.
  - `leaderboard/rank.ts` : tri et rangs.
  - `game/` : types, contrat de jeu, points, progression de difficulté, questions factices, `answer-format.ts` (détection du format d'une question à partir de ses choix) et `availability.ts` (jeux proposés par un cours) et `crossword.ts` (grille de « Mots fléchés », voir ADR 0016).
- `supabase/migrations/` : schéma de la base en SQL ; `supabase/seed.sql` : cours de démonstration publié (`DEMO2026`, 12 questions, sans accès administrateur).

## Modèle de données

- `accounts` : compte professeur (e-mail unique sans tenir compte de la casse, nom affiché, empreinte scrypt du mot de passe).
- `sessions` : session d'un compte, empreinte du jeton du cookie, date d'expiration.
- `courses` : titre, code de partage public, empreinte du jeton d'administration secret, état (`draft` ou `published`), `generation_count` (générations IA consommées), `owner_id` (compte propriétaire, vide pour un cours géré par son lien), `visibility` (`private` ou `public`), `subject`, `level`, `description`, `allow_remix`, `forked_from` (cours d'origine d'une copie), `disabled_games` (identifiants des jeux que le professeur masque), `game_speed` (vitesse des jeux chronométrés : `fast`, `normal`, `slow` ou `none`, voir ADR 0015).
- `documents` : fichier déposé (chemin dans le bucket privé `documents`), rattaché à un cours.
- `courses.overview` : synthèse du cours entier, rédigée par la première génération puis modifiable par le professeur.
- `lessons` : notion (fiche de cours) d'un cours : titre, résumé, points clés, exemple, piège fréquent, position.
- `questions` : énoncé, 4 choix, bonne réponse, explication, explication de chaque choix (`choice_explanations`, vide ou 4 textes), difficulté, format de réponse (`answer_format` : `number`, `word` ou `phrase`, détecté par le code à chaque écriture, voir ADR 0012), notion (`lesson_id`, facultative, toujours du même cours grâce à une clé étrangère composite), rattachée à un cours. Pas d'état de brouillon par question : l'état du cours seul décide de la visibilité, donc un cours publié montre aussitôt les questions nouvellement générées.
- `players` : pseudo unique dans le cours, empreinte du jeton du joueur.
- `runs` : une partie d'un joueur à un jeu, avec `question_ids`, la liste des questions tirées au lancement. `game_id = 'review'` marque une révision des erreurs, hors classement.
- `answers` : partie, question, juste ou fausse, temps, points, et soit `choice_index` soit `typed_answer` (réponse tapée), jamais les deux ; aucun des deux pour un temps écoulé, alors toujours faux et à 0 point (contrainte de table, voir ADR 0013).
- `scores` : meilleure partie (`best_points`) par joueur et par jeu ; le classement global est la somme des meilleurs scores par jeu. Seule table lisible par le navigateur, et seulement pour les cours publiés (`is_course_published`).
- Fonctions SQL : `record_answer` (enregistrement atomique d'une réponse, voir ADR 0004 ; dernier paramètre `p_typed_answer text default null` pour une réponse tapée, voir ADR 0012 ; ne touche pas `scores` pour une révision), `claim_generation_slot` (voir ADR 0005), `list_public_courses` et `fork_course` (bibliothèque, voir ADR 0009 ; la copie reprend notions et synthèse), `list_player_mistakes` (questions dont la dernière réponse du joueur est fausse, voir ADR 0010), `submit_choice_answer` (vérifie, note et enregistre un choix ou un temps écoulé en un seul appel, voir ADR 0014).

## Flux de données

### Génération des questions

1. Le professeur, connecté (le code professeur est demandé à l'inscription si `TEACHER_ACCESS_CODE` est défini), crée un cours ; le serveur l'ouvre sur `/prof/cours/<id>`.
2. Le professeur donne le thème du cours (matière, thème, niveau, prérempli avec le titre), qui suffit seul (ADR 0017), et peut ajouter des documents : pour chaque document, le navigateur demande une URL signée à `/api/admin/documents` (POST), dépose le fichier directement dans Supabase Storage, sans passer par une fonction Vercel (limite de taille de requête), puis l'enregistre (PUT).
3. `/api/admin/generate` vérifie le jeton, réserve une génération (`claim_generation_slot`, refus au-delà du plafond), lit les documents, prépare l'entrée du modèle (thème entre balises `<sujet>`, PDF et images transmis tels quels, PowerPoint et Word convertis en texte ; sans document, le modèle s'appuie sur des connaissances établies du niveau visé), y ajoute la liste des notions existantes et les énoncés des questions déjà présentes (pour ne pas les réécrire), et appelle l'API Claude avec une sortie structurée : questions, nouvelles notions et synthèse (ADR 0010).
4. La sortie est validée par un schéma ; les nouvelles notions valides sont enregistrées, puis les questions valides avec l'identifiant de leur notion, puis la synthèse si le cours n'en avait pas. Si le cours est déjà publié, les élèves les voient aussitôt.
5. Le professeur relit, corrige, supprime les notions et les questions, puis publie.

### Comptes et sessions

1. L'inscription ou la connexion passe par une action serveur : le mot de passe est haché ou vérifié par scrypt, puis le serveur crée une ligne `sessions` (empreinte du jeton) et pose le jeton brut dans un cookie `httpOnly`, `SameSite=Lax`.
2. Les pages lisent la session par `getCurrentAccount`, derrière une frontière `<Suspense>` (Cache Components) ; les pages réservées appellent `requireAccount`, qui renvoie vers `/connexion?suite=<page>`.
3. Chaque action ou route d'administration résout l'accès par `resolveAdminCourse` : jeton d'administration d'un cours sans propriétaire, ou identifiant de cours dont le compte de la session est propriétaire.
4. La déconnexion supprime la ligne `sessions` et le cookie.

### Bibliothèque

1. Le propriétaire passe son cours en public avec une matière et un niveau ; le cours est listé dès qu'il est publié.
2. `/bibliotheque` lit les filtres de l'URL, puis appelle `list_public_courses` côté serveur (aucune empreinte de jeton ni e-mail renvoyé).
3. « Dupliquer » appelle `fork_course` pour le compte connecté : nouveau cours privé en brouillon, questions copiées, aucune génération consommée. Le professeur arrive sur la page de la copie.

### Partie d'un élève

1. L'élève ouvre le lien du cours et saisit un pseudo ; `/api/play/join` crée le joueur et renvoie son jeton, gardé dans le navigateur.
2. Le mini-jeu demande une partie à `/api/play/runs`, avec les niveaux de difficulté choisis par l'élève sur la page du cours (`difficulties`, gardés dans le navigateur) : le serveur refuse (409) un jeu que le cours ne propose pas (désactivé par le professeur ou pas assez de questions du bon format) ou que les niveaux choisis ne suffisent pas à alimenter, tire les questions de ces niveaux, les ordonne par difficulté, enregistre leur liste dans `runs.question_ids` et les renvoie sans la bonne réponse, avec la vitesse du cours et, pour « Mots fléchés », la grille calculée sur le serveur à partir des réponses (positions et longueurs des mots, jamais leurs lettres, voir ADR 0016) ; le moteur de jeu en tire les durées (`gameTiming`, prop `timing` du contrat de jeu : temps de réponse, ou `null` sans temps, et vitesse de chute, voir ADR 0015).
3. Chaque réponse part vers `/api/play/answer` : le serveur la note et appelle `record_answer`, qui l'enregistre (un choix ou un temps écoulé passe par `submit_choice_answer`, qui fait vérification, notation, enregistrement et lecture de la fiche en un seul aller-retour vers la base, voir ADR 0014 ; un jeu à saisie envoie `typed` au lieu de `choiceIndex` : le serveur le note, nombres comparés numériquement, mots sans casse ni accents, et ne l'accepte que d'un jeu `typed` pour une question d'un format qu'il accepte ; quand le temps s'écoule, le jeu envoie `timedOut: true`, noté faux et à 0 point, pour obtenir lui aussi le verdict, voir ADR 0013), cumule les points de la partie et met à jour la meilleure partie dans `scores`. Le serveur renvoie le résultat à l'élève, qui apprend seulement à ce moment la bonne réponse, l'explication du choix fait et la fiche de la notion, qu'il ouvre sans quitter le jeu.
4. Supabase Realtime diffuse le changement de score ; les classements ouverts se mettent à jour sans rechargement.
5. En fin de partie, l'élève voit les notions à revoir et les ouvre dans le même panneau, sans quitter l'écran de fin (qui ne vit qu'en mémoire). « Réviser mes erreurs » lance une partie `review` (`/api/play/runs` avec `gameId: "review"`) : le serveur tire les questions de `list_player_mistakes`, les points valent 0 et `record_answer` ne touche pas `scores`.
6. Le menu « Le cours » lit la synthèse et les notions côté serveur, pour un cours publié seulement.

## Invariants

- La clé de l'API Claude et la clé secrète Supabase ne sont lues que côté serveur ; aucun fichier chargé par le navigateur ne les importe.
- Le navigateur n'écrit jamais directement en base : toute écriture passe par une route serveur.
- La bonne réponse d'une question n'est envoyée au navigateur qu'après la réponse de l'élève, comme l'explication de chaque choix et le lien entre la question et sa notion. Les fiches de notion, elles, ne contiennent pas de réponse et sont lisibles par tous pour un cours publié.
- Une question ne peut pointer que vers une notion de son propre cours (clé étrangère composite).
- Une révision des erreurs ne rapporte aucun point et n'apparaît pas au classement.
- Les points sont calculés côté serveur uniquement, et une réponse tapée est notée côté serveur uniquement : la bonne réponse ne part vers le navigateur que dans le verdict, saisie ou choix.
- Le format d'une question est détecté par le code à partir de ses choix, jamais déclaré par le modèle ; un cours ne propose un jeu que s'il a assez de questions des formats du jeu (`GAME_META`, `availability.ts`).
- Un mini-jeu ne dépend que du contrat de jeu : ajouter un jeu, c'est ajouter un dossier dans `src/games/`, une entrée dans `GAME_META` (formats, minimum de questions, type de saisie) et une au registre.
- Toute sortie du modèle est validée par un schéma avant d'être enregistrée.
- Les pages du professeur exigent le jeton d'administration d'un cours sans propriétaire, ou la session du compte propriétaire. Un cours rattaché à un compte ne répond plus à aucun jeton.
- Les mots de passe et les jetons de session ne sont stockés que sous forme d'empreinte ; le navigateur ne lit jamais `accounts` ni `sessions`.
- Seuls les cours publics et publiés sont listés ou duplicables, et seulement si leur auteur l'autorise ; la duplication exige un compte, car la copie contient les bonnes réponses.
- Supprimer un cours (`deleteCourseWithFiles`) supprime sa ligne : toutes les clés étrangères vers `courses` sont en `on delete cascade` (questions, notions, documents, joueurs, parties, réponses, scores), puis le serveur efface ses fichiers du stockage, que la base ne tient pas. Les copies d'autres professeurs restent (`forked_from` passe à vide).
- Une partie ne peut enregistrer que les questions tirées au lancement (`runs.question_ids`), et une partie de survie s'arrête à la dernière vie : `record_answer` le vérifie en base, sous verrou.
- Le score d'un joueur par jeu est sa meilleure partie : une nouvelle partie ne peut jamais le baisser.
- Chaque cours est limité à `MAX_GENERATIONS_PER_COURSE` générations IA (`claim_generation_slot`). Créer un cours exige un compte, et, si `TEACHER_ACCESS_CODE` est défini, créer un compte exige ce code.

## Sujets transverses

- Configuration : variables d'environnement, lues et validées une seule fois dans `src/lib/config`. Le serveur valide au démarrage (`src/instrumentation.ts`) les variables Supabase et l'URL publique, et s'arrête en nommant celles qui manquent, sans afficher leur valeur. Les variables de l'API Claude ne sont exigées qu'à l'appel de `getClaudeConfig`, pour que l'équipe lance l'application sans la clé personnelle. Les réglages métier (points par difficulté, règle de progression, plafonds de taille de document et de nombre de questions) sont des constantes nommées dans ce module, un fichier par domaine pour éviter les conflits entre zones.
- Erreurs et journalisation : les routes serveur renvoient une erreur lisible sans détail interne ; le détail est journalisé côté serveur. Un échec de génération n'efface pas les questions déjà enregistrées.
- Sécurité : comptes pour les professeurs seulement (ADR 0008), les élèves jouent avec un pseudo (ADR 0002). Le jeton d'administration et le jeton de session sont longs et aléatoires. La base est en lecture seule pour le navigateur grâce aux règles d'accès Supabase (seuls les scores des cours publiés sont lisibles) ; les écritures utilisent la clé secrète côté serveur. Les documents sont dans un espace de stockage privé. Le contenu des documents est une donnée : il ne modifie jamais les consignes données au modèle.
- Tests : tests unitaires sur la logique pure de `src/lib/` (points, progression, validation de la sortie du modèle). Le reste est vérifié à la main sur le parcours complet.
