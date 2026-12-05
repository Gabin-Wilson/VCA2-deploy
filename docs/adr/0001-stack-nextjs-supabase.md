# 0001. Stack Next.js, Supabase et Vercel

- Status: accepted
- Date: 2026-12-05

## Context

Trois personnes ont 24 heures pour livrer une plateforme web avec dépôt de documents, génération de QCM par l'API OpenAI, mini-jeux et classements en direct, accessible par une URL publique pour la démo. La clé OpenAI est personnelle et doit rester côté serveur. Il n'y a pas de temps pour écrire et héberger une infrastructure temps réel.

## Decision

Une seule application Next.js en TypeScript, déployée sur Vercel, avec Supabase pour la base Postgres, le stockage des documents et le temps réel. Style avec Tailwind CSS, validation de schéma avec Zod, gestionnaire de paquets npm.

## Alternatives considered

- React (Vite) + Convex : temps réel natif et très peu de code, mais outil à apprendre pendant le hackathon.
- React (Vite) + Node + Socket.IO + SQLite : contrôle total, mais serveur temps réel et hébergement à écrire soi-même.
- React (Vite) + FastAPI + WebSocket + Postgres : deux langages et deux déploiements pour une équipe de trois.

Comparaison complète : `project.md`, section « Propositions de stack, classées ».

## Consequences

- Un seul langage et un seul dépôt : chacun peut intervenir partout.
- Les classements en direct reposent sur Supabase Realtime, sans serveur WebSocket à maintenir.
- Les fonctions Vercel limitent la taille des requêtes et la durée d'exécution : les documents sont déposés directement dans Supabase Storage et la durée de génération doit être surveillée.
- Les règles d'accès Supabase doivent être écrites pour que le navigateur reste en lecture seule.
- Un mode de jeu synchrone, s'il est ajouté, devra s'appuyer sur les canaux temps réel de Supabase.
