# VCA2

Plateforme de révision par mini-jeux : un professeur dépose ses documents de cours, une IA en tire des QCM, les élèves jouent et se classent en direct.

Projet du hackathon VCA #2 (Vibe Coding Arena, Lille), track Education of tomorrow. Le brief complet est dans `project.md`.

## Pourquoi

Écrire un quiz prend du temps au professeur, et un quiz classique motive peu les élèves. Ici, les questions sont générées à partir du vrai cours, classées par difficulté, puis jouées sous plusieurs formes avec un classement par jeu et un classement global.

## Démarrage rapide

Prérequis : Node.js 22 ou plus récent, npm, un projet Supabase, une clé API OpenAI.

```bash
git clone https://github.com/Leo-Batilliot/VCA2.git
cd VCA2
cp .env.example .env
npm install
npm run dev
```

Renseigner `.env` avant de lancer. Le serveur vérifie les variables au démarrage et s'arrête en nommant celles qui manquent. Les valeurs d'exemple de `.env.example` suffisent pour afficher les pages ; il faut les vraies valeurs Supabase pour lire ou écrire en base. L'application écoute sur `http://localhost:3000`.

Scripts :

- `npm run dev` : serveur de développement ;
- `npm run lint` : ESLint et vérification du format (Prettier) ; `npm run format` corrige le format ;
- `npm run typecheck` : génère les types des routes puis vérifie les types ;
- `npm run test` : tests unitaires (Vitest) ;
- `npm run build` : build de production.

## Utilisation

- Professeur : créer un cours, déposer des documents, relire les questions générées, publier, partager le lien élève.
- Élève : ouvrir le lien, saisir un pseudo, jouer aux mini-jeux, suivre les classements.

## Configuration

Tout passe par des variables d'environnement, listées dans `.env.example`.

- `OPENAI_API_KEY` : clé API OpenAI, serveur uniquement. Pas de valeur par défaut. Facultative au démarrage : seule la génération des questions l'exige.
- `OPENAI_MODEL` : identifiant du modèle utilisé pour générer les questions. Pas de valeur par défaut. Facultatif au démarrage, comme la clé.
- `TEACHER_ACCESS_CODE` : code d'accès professeur, serveur uniquement. Facultatif, sans valeur par défaut. S'il est défini, la création d'un cours exige ce code (champ « Code professeur » sur `/prof/nouveau`) ; s'il est vide ou absent, la création reste ouverte à tous. À définir sur le déploiement public : sans lui, n'importe qui peut créer des cours et consommer le budget OpenAI (déjà plafonné à 5 générations par cours).
- `NEXT_PUBLIC_SUPABASE_URL` : URL du projet Supabase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` : clé publique Supabase, utilisée par le navigateur (lecture seule).
- `SUPABASE_SECRET_KEY` : clé secrète Supabase, serveur uniquement (écritures).
- `NEXT_PUBLIC_APP_URL` : URL publique de l'application, sert à construire les liens partagés. `http://localhost:3000` en local.

## Documentation

- Brief : `project.md`
- Architecture : `docs/architecture.md`
- Roadmap : `docs/roadmap.md`
- Décisions : `docs/adr/`
- Contribuer : `CONTRIBUTING.md`

## Licence

Aucune licence choisie pour l'instant : tous droits réservés par l'équipe.
