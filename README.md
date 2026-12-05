# VCA2

Plateforme de révision par mini-jeux : un professeur dépose ses documents de cours, une IA en tire des QCM, les élèves jouent et se classent en direct.

Projet du hackathon VCA #2 (Vibe Coding Arena, Lille), track Education of tomorrow. Le brief complet est dans `project.md`.

## Pourquoi

Écrire un quiz prend du temps au professeur, et un quiz classique motive peu les élèves. Ici, les questions sont générées à partir du vrai cours, classées par difficulté, puis jouées sous plusieurs formes avec un classement par jeu et un classement global.

## Démarrage rapide

Le code applicatif n'existe pas encore : il est créé par l'axe 1 de `docs/roadmap.md`. Une fois cet axe terminé :

Prérequis : Node.js 22 ou plus récent, npm, un projet Supabase, une clé API OpenAI.

```bash
git clone https://github.com/Leo-Batilliot/VCA2.git
cd VCA2
cp .env.example .env
npm install
npm run dev
```

Renseigner `.env` avant de lancer. L'application écoute sur `http://localhost:3000`.

## Utilisation

- Professeur : créer un cours, déposer des documents, relire les questions générées, publier, partager le lien élève.
- Élève : ouvrir le lien, saisir un pseudo, jouer aux mini-jeux, suivre les classements.

## Configuration

Tout passe par des variables d'environnement, listées dans `.env.example`.

- `OPENAI_API_KEY` : clé API OpenAI, serveur uniquement. Pas de valeur par défaut.
- `OPENAI_MODEL` : identifiant du modèle utilisé pour générer les questions. Pas de valeur par défaut.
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
