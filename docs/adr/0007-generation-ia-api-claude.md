# 0007. Génération des questions par l'API Claude, côté serveur

- Status: accepted
- Date: 2026-12-05

## Context

L'ADR 0003 confiait la génération des QCM à l'API OpenAI, avec la clé personnelle de Gabin. L'équipe préfère utiliser Claude (Anthropic). Le besoin ne change pas :

- lire des PDF, des images et du texte ;
- répondre dans un format structuré, validé avant l'enregistrement ;
- garder la clé côté serveur et maîtriser le coût.

Un abonnement Claude.ai ne peut pas servir à une application : il faut une clé de l'API Claude, facturée à l'usage.

## Decision

L'API Claude remplace l'API OpenAI. Elle est appelée uniquement depuis les routes serveur, avec le SDK officiel `@anthropic-ai/sdk`.

- **Configuration** : la clé et le modèle viennent de `ANTHROPIC_API_KEY` et `ANTHROPIC_MODEL` ; `.env.example` propose `claude-opus-5-5`.
- **Entrées** : les PDF partent en blocs `document`, les images en blocs `image` (base64). Le texte, y compris celui extrait des fichiers Word et PowerPoint (ADR 0006), part en blocs `text`.
- **Sortie** : la sortie structurée suit le schéma Zod (`output_config.format`). Elle est validée une seconde fois par `validateGeneratedQuestions`.
- **Appel** : il est envoyé en streaming pour éviter les délais HTTP. L'effort est réglé à `medium` et le plafond de tokens est fixé en configuration (`src/lib/config/generation.ts`).
- **Refus** : pour les modèles qui l'acceptent, un modèle de secours côté serveur (`fallbacks: "default"`) reprend une demande refusée dans le même appel. Un refus final devient un message clair pour le professeur.

L'ADR 0005 (protection du budget) s'applique désormais à la clé de l'API Claude : code professeur, 5 générations par cours, limite de dépense posée sur le compte de l'API Claude.

## Alternatives considered

- Garder OpenAI : écarté, l'équipe préfère Claude.
- Utiliser l'abonnement Claude.ai : impossible, une application ne peut pas s'en servir.
- Prendre en charge les deux fournisseurs : double code et double test pour un hackathon de 24 h.

## Consequences

- Le SDK `openai` est retiré ; `@anthropic-ai/sdk` le remplace.
- Les variables `OPENAI_API_KEY` et `OPENAI_MODEL` deviennent `ANTHROPIC_API_KEY` et `ANTHROPIC_MODEL` : chacun doit mettre à jour son `.env` et les variables Vercel.
- Changer de modèle (Opus, Sonnet, Haiku) ne demande aucune modification du code.
- Les tests restent sans appel réel : le client Claude est simulé.
