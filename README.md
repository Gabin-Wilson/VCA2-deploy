# VCA2

Plateforme de révision par mini-jeux : un professeur dépose ses documents de cours, une IA en tire des QCM, les élèves jouent et se classent en direct.

Projet du hackathon VCA #2 (Vibe Coding Arena, Lille), track Education of tomorrow. Le brief complet est dans `project.md`.

## Pourquoi

Écrire un quiz prend du temps au professeur, et un quiz classique motive peu les élèves. Ici, les questions sont générées à partir du vrai cours, classées par difficulté, puis jouées sous plusieurs formes avec un classement par jeu et un classement global.

## Démarrage rapide

Prérequis : Node.js 22 ou plus récent, npm, un projet Supabase, une clé de l'API Claude (https://platform.claude.com).

```bash
git clone https://github.com/Leo-Batilliot/VCA2.git
cd VCA2
cp .env.example .env
npm install
npm run dev
```

Avant de lancer, préparer la base (section suivante) et renseigner `.env`. Le serveur vérifie les variables au démarrage et s'arrête en nommant celles qui manquent. Les valeurs d'exemple de `.env.example` suffisent pour afficher les pages ; il faut les vraies valeurs Supabase pour lire ou écrire en base. L'application écoute sur `http://localhost:3000`.

### Base de données

1. Créer un projet Supabase, puis copier son URL, sa clé publique et sa clé secrète dans `.env`.
2. Appliquer les migrations de `supabase/migrations/` dans l'ordre : coller chaque fichier dans l'éditeur SQL de Supabase (`20261205120000_initial_schema.sql`, `20261205180000_harden_play_and_generation.sql`, `20261205210000_accounts_and_library.sql`, `20261206090000_course_lessons.sql`, `20261206120000_answer_formats.sql`, `20261207090000_timed_out_answers.sql`, `20261207100000_submit_choice_answer.sql`, puis `20261207110000_game_speed.sql`), ou lancer `supabase db push` avec la CLI Supabase.
3. Facultatif : exécuter `supabase/seed.sql` pour charger le cours de démonstration publié « Démo : le système solaire » (12 questions, 5 fiches de cours et une synthèse), jouable sur `/c/DEMO2026`. Le fichier se relance sans risque, par exemple après la migration des fiches de cours. Ce cours n'a pas de lien d'administration.
4. Vérifier dans Supabase que Realtime est activé pour la table `scores` : la migration l'ajoute à la publication `supabase_realtime`, sans quoi les classements ne se mettent pas à jour en direct.

Scripts :

- `npm run dev` : serveur de développement ;
- `npm run lint` : ESLint et vérification du format (Prettier) ; `npm run format` corrige le format ;
- `npm run typecheck` : génère les types des routes puis vérifie les types ;
- `npm run test` : tests unitaires (Vitest) ;
- `npm run build` : build de production.

## Utilisation

- Professeur :
  1. Créer un compte sur `/inscription` (nom affiché, e-mail, mot de passe, et code professeur si `TEACHER_ACCESS_CODE` est défini), ou se connecter sur `/connexion`. « Mes cours » (`/prof`) liste ses cours.
  2. « Créer un cours » (`/prof/nouveau`) : saisir le titre ; le cours s'ouvre sur `/prof/cours/<id>`. Y donner le « Thème du cours » (matière, thème, niveau : il suffit seul, sans document), et au besoin déposer des documents (PDF, texte, Markdown, Word, PowerPoint, images) ou coller du texte, choisir le « Type de réponses visé » (mixte, surtout numériques ou surtout en un mot) et la « Difficulté des questions » (Facile, Moyen, Difficile, un ou plusieurs niveaux), lancer la génération IA (5 par cours au plus), relire, corriger ou supprimer les questions.
  3. Publier le cours : la page affiche le lien élève `/c/<code>`, son QR code et le lien du classement projetable `/c/<code>/classement`. Les fiches de cours se téléchargent en PDF depuis `/c/<code>/cours` (« Toutes les fiches (PDF) ») ou depuis chaque fiche.
  4. Chaque question reçoit un format (badge « Nombre » ou « Mot » dans la liste). La section « Jeux proposés aux élèves » permet de masquer des mini-jeux ; un jeu sans assez de questions compatibles n'est de toute façon pas proposé (« Mots fléchés » demande au moins 4 questions à réponse en un mot : choisir « surtout en un mot » à la génération). « Vitesse des jeux » règle le temps des jeux chronométrés pour toute la classe : rapide, moyen, lent ou sans temps. Côté élève, la page du cours permet de choisir le niveau des questions jouées. En bas de la page du cours, « Supprimer le cours » l'efface définitivement après confirmation, avec ses questions, notions, documents, élèves et classement.
  5. Les questions générées après la publication sont visibles des élèves immédiatement : il n'y a pas de brouillon par question.
  6. Section « Bibliothèque » : passer le cours en public (matière et niveau obligatoires) pour le lister dans `/bibliotheque`, et autoriser ou non sa duplication.
  7. Dans `/bibliotheque`, « Dupliquer » copie un cours public dans ses cours, en brouillon privé, questions comprises.
  8. Un cours créé avant les comptes reste gérable par son lien `/admin/<jeton>` ; « Rattacher à mon compte » (sur cette page ou dans « Mes cours ») le range dans le compte et désactive le lien.
- Élève, sans compte : ouvrir `/c/<code>` ou choisir un cours dans `/bibliotheque`, saisir un pseudo, choisir un mini-jeu (`/c/<code>/jouer/<jeu>` : quiz chrono, survie, réponses qui tombent, astéroïdes ; ce dernier, où l'on tape un nombre, n'apparaît que si le cours a au moins 3 questions à réponse numérique), suivre le classement du jeu et le classement global en direct. Le pseudo est conservé dans le navigateur.

## Configuration

Tout passe par des variables d'environnement, listées dans `.env.example`.

- `ANTHROPIC_API_KEY` : clé de l'API Claude, serveur uniquement, créée sur https://platform.claude.com (un abonnement Claude.ai ne suffit pas). Pas de valeur par défaut. Facultative au démarrage : seule la génération des questions l'exige.
- `ANTHROPIC_MODEL` : identifiant du modèle Claude qui génère les questions, par exemple `claude-opus-5-5`. Pas de valeur par défaut. Facultatif au démarrage, comme la clé.
- `TEACHER_ACCESS_CODE` : code d'accès professeur, serveur uniquement. Facultatif, sans valeur par défaut. S'il est défini, la création d'un compte professeur exige ce code (champ « Code professeur » sur `/inscription`) ; s'il est vide ou absent, l'inscription reste ouverte à tous. Créer ou dupliquer un cours exige un compte. À définir sur le déploiement public : sans lui, n'importe qui peut créer un compte, des cours, consommer le budget de l'API Claude (déjà plafonné à 5 générations par cours) et lire les bonnes réponses des cours publics duplicables.
- `NEXT_PUBLIC_SUPABASE_URL` : URL du projet Supabase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` : clé publique Supabase, utilisée par le navigateur (lecture seule).
- `SUPABASE_SECRET_KEY` : clé secrète Supabase, serveur uniquement (écritures).
- `NEXT_PUBLIC_APP_URL` : URL publique de l'application, sert à construire les liens partagés. `http://localhost:3000` en local.

## Documentation

- Brief : `project.md`
- Architecture : `docs/architecture.md`
- Design system (couleurs, polices, composants) : `docs/design-system.md`
- Roadmap : `docs/roadmap.md`
- Décisions : `docs/adr/`
- Contribuer : `CONTRIBUTING.md`

## Licence

Aucune licence choisie pour l'instant : tous droits réservés par l'équipe.
