# 0008. Comptes professeurs, sessions maison

- Status: accepted, amended by 0019 (un seul type de compte, le code d'accès ne verrouille plus l'inscription, rattachement supprimé)
- Date: 2026-12-05

## Context

L'ADR 0002 a écarté les comptes pour gagner du temps : le professeur gère son cours par un lien d'administration secret. Ce choix tient mal avec la bibliothèque de cours publics (ADR 0009). Un cours public doit afficher son auteur, et un professeur doit retrouver ses cours et ses copies sans collectionner des liens. Dupliquer un cours révèle aussi ses bonnes réponses, donc il faut savoir qui duplique. Les élèves, eux, doivent toujours rejoindre un cours en quelques secondes sur leur téléphone.

## Decision

Les professeurs ont un compte (nom affiché, e-mail, mot de passe) ; les élèves restent sans compte et jouent avec un pseudo. L'authentification est écrite dans l'application, sans nouvelle dépendance :

- les mots de passe sont hachés par scrypt (`node:crypto`), avec un sel aléatoire et des paramètres stockés dans chaque empreinte (`src/lib/security/passwords.ts`) ;
- une session est un jeton aléatoire de 256 bits, gardé dans un cookie `httpOnly`, `SameSite=Lax`, `Secure` en HTTPS, valable 30 jours ; la table `sessions` n'en garde que l'empreinte SHA-256, comme pour les jetons d'administration et de joueur ;
- tout passe par le serveur avec la clé secrète : le navigateur ne lit jamais `accounts` ni `sessions` ;
- `TEACHER_ACCESS_CODE` protège désormais l'inscription ; créer ou dupliquer un cours exige d'être connecté ;
- un cours créé avec un compte appartient à ce compte (`courses.owner_id`) et se gère sur `/prof/cours/<id>` ; son jeton d'administration est aléatoire et n'est jamais montré ;
- les cours créés avant les comptes gardent leur lien `/admin/<jeton>` ; un professeur connecté peut les rattacher à son compte, ce qui remplace le jeton et désactive l'ancien lien.

Les actions et les routes d'administration acceptent les deux preuves (`AdminAccess`, `resolveAdminCourse`) : le jeton d'administration, ou l'identifiant du cours accompagné d'une session dont le compte possède ce cours.

## Alternatives considered

- Supabase Auth avec `@supabase/ssr` : solution éprouvée, mais nouvelle dépendance, configuration du tableau de bord, et confirmation par e-mail limitée à quelques envois par heure sur le SMTP par défaut, ce qui bloquerait la démo.
- Lien magique par e-mail : pas de mot de passe à gérer, mais dépend aussi de l'envoi d'e-mails.
- Garder uniquement les liens d'administration : pas d'auteur affichable, pas de « Mes cours », et la duplication ne serait protégée que par le code professeur.
- Comptes élèves : progression conservée entre appareils, mais friction à l'entrée en classe ; reporté.

## Consequences

- Le professeur retrouve tous ses cours depuis n'importe quel appareil ; un cours public a un auteur.
- Pas de vérification d'e-mail ni de mot de passe oublié : un compte perdu ne se récupère pas sans intervention en base. À ajouter avant un usage réel.
- Pas de limitation du nombre d'essais de connexion : scrypt ralentit chaque essai, mais un plafond par adresse ou par IP reste à ajouter.
- Les cookies de session étant `SameSite=Lax`, les routes d'administration appelées par `fetch` avec un en-tête personnalisé ne sont pas exposées aux requêtes intersites.
- Le schéma gagne `accounts`, `sessions` et `courses.owner_id` (migration `20261205210000_accounts_and_library.sql`) ; l'ADR 0002 reste valable pour les élèves et pour les anciens cours.
