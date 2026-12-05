# Architecture

Architecture cible. Le code est créé à partir de l'axe 1 de `docs/roadmap.md` ; ce document est mis à jour dès que la structure réelle s'en écarte.

## Vue d'ensemble

Une application Next.js unique, déployée sur Vercel, sert les pages (professeur, élève, classements) et les routes serveur. Supabase fournit la base Postgres, le stockage des documents et la diffusion temps réel des classements. Les routes serveur sont les seules à parler à l'API OpenAI et à écrire en base.

```mermaid
flowchart LR
  Prof[Navigateur professeur] -->|pages, actions| Next[Next.js sur Vercel]
  Eleve[Navigateur élève] -->|pages, réponses| Next
  Prof -->|dépôt direct des documents| Storage[(Supabase Storage)]
  Next -->|lit les documents| Storage
  Next -->|génère les QCM| OpenAI[API OpenAI]
  Next -->|lit et écrit| DB[(Supabase Postgres)]
  DB -->|Realtime : scores| Eleve
  DB -->|Realtime : scores| Prof
```

## Carte du code

- `src/app/` : pages et routes serveur (`src/app/api/`). Dépend de tout le reste ; rien ne dépend de lui.
- `src/components/` : composants d'interface partagés. Ne dépend ni de la base ni de l'IA.
- `src/games/` : un dossier par mini-jeu, plus le registre des jeux. Dépend seulement de `src/components/` et du contrat de jeu défini dans `src/lib/`.
- `src/instrumentation.ts` : exécuté au démarrage du serveur, valide la configuration.
- `src/lib/config/` : `env.ts` (schémas des variables d'environnement), `server.ts` (secrets, serveur uniquement grâce à `server-only`), `public.ts` (variables `NEXT_PUBLIC_`, utilisables dans le navigateur), et un fichier de constantes métier par domaine (`generation.ts` pour les plafonds de génération).
- `src/lib/` : configuration, clients Supabase (navigateur et serveur), client OpenAI, génération des questions, progression de difficulté, calcul des points. Ne dépend jamais de `src/app/` ni de `src/games/`.
- `supabase/migrations/` : schéma de la base en SQL.

## Modèle de données

- cours : titre, code de partage public, jeton d'administration secret, état (brouillon ou publié).
- document : fichier déposé, rattaché à un cours.
- question : énoncé, choix, bonne réponse, explication, difficulté, rattachée à un cours.
- joueur : pseudo, rattaché à un cours.
- réponse : joueur, question, mini-jeu, juste ou fausse, temps, points.
- score : total de points par joueur et par mini-jeu ; le classement global en est la somme.

## Flux de données

### Génération des questions

1. Le professeur crée un cours ; le serveur renvoie le lien d'administration.
2. Le navigateur dépose chaque document directement dans Supabase Storage, sans passer par une fonction Vercel (limite de taille de requête).
3. Une route serveur lit les documents, prépare l'entrée pour le modèle (PDF et images transmis tels quels, PowerPoint et Word convertis en texte), et appelle l'API OpenAI en demandant une sortie structurée.
4. La sortie est validée par un schéma ; les questions valides sont enregistrées en brouillon.
5. Le professeur relit, corrige, puis publie.

### Partie d'un élève

1. L'élève ouvre le lien du cours et saisit un pseudo ; le serveur crée le joueur.
2. Le moteur de jeu demande les questions au serveur, ordonnées par difficulté, sans la bonne réponse.
3. Le mini-jeu envoie chaque réponse au serveur, qui la valide, calcule les points et met à jour le score.
4. Supabase Realtime diffuse le changement de score ; les classements ouverts se mettent à jour sans rechargement.

## Invariants

- La clé OpenAI et la clé secrète Supabase ne sont lues que côté serveur ; aucun fichier chargé par le navigateur ne les importe.
- Le navigateur n'écrit jamais directement en base : toute écriture passe par une route serveur.
- La bonne réponse d'une question n'est envoyée au navigateur qu'après la réponse de l'élève.
- Les points sont calculés côté serveur uniquement.
- Un mini-jeu ne dépend que du contrat de jeu : ajouter un jeu, c'est ajouter un dossier dans `src/games/` et une entrée au registre.
- Toute sortie du modèle est validée par un schéma avant d'être enregistrée.
- Les pages du professeur exigent le jeton d'administration du cours.
- Une partie ne peut enregistrer que les questions tirées au lancement (`runs.question_ids`), et une partie de survie s'arrête à la dernière vie : `record_answer` le vérifie en base, sous verrou.
- Chaque cours est limité à `MAX_GENERATIONS_PER_COURSE` générations IA (`claim_generation_slot`), et, si `TEACHER_ACCESS_CODE` est défini, la création d'un cours exige ce code.

## Sujets transverses

- Configuration : variables d'environnement, lues et validées une seule fois dans `src/lib/config`. Le serveur valide au démarrage (`src/instrumentation.ts`) les variables Supabase et l'URL publique, et s'arrête en nommant celles qui manquent, sans afficher leur valeur. Les variables OpenAI ne sont exigées qu'à l'appel de `getOpenAIConfig`, pour que l'équipe lance l'application sans la clé personnelle. Les réglages métier (points par difficulté, règle de progression, plafonds de taille de document et de nombre de questions) sont des constantes nommées dans ce module, un fichier par domaine pour éviter les conflits entre zones.
- Erreurs et journalisation : les routes serveur renvoient une erreur lisible sans détail interne ; le détail est journalisé côté serveur. Un échec de génération n'efface pas les questions déjà enregistrées.
- Sécurité : pas de compte (ADR 0002). Le jeton d'administration est long et aléatoire. La base est en lecture seule pour le navigateur grâce aux règles d'accès Supabase (seuls les scores des cours publiés sont lisibles) ; les écritures utilisent la clé secrète côté serveur. Les documents sont dans un espace de stockage privé. Le contenu des documents est une donnée : il ne modifie jamais les consignes données au modèle.
- Tests : tests unitaires sur la logique pure de `src/lib/` (points, progression, validation de la sortie du modèle). Le reste est vérifié à la main sur le parcours complet.
