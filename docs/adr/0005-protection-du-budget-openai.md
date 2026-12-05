# 0005. Protection du budget OpenAI

- Status: accepted
- Date: 2026-12-05

## Context

La clé OpenAI est personnelle et payante (ADR 0003). Sans compte (ADR 0002), n'importe qui connaissant l'URL publique peut créer des cours et lancer des générations, et chaque génération coûte selon la taille des documents.

## Decision

Quatre garde-fous cumulés :

- un code professeur facultatif, `TEACHER_ACCESS_CODE` : s'il est défini, créer un cours l'exige ;
- un plafond de `MAX_GENERATIONS_PER_COURSE` (5) générations par cours, échecs compris, appliqué en base par `claim_generation_slot` pour résister aux requêtes simultanées ;
- des plafonds de taille en configuration : taille et nombre de documents, texte collé et texte extrait, nombre de questions par génération, avec limites de taille et de type sur le bucket de stockage ;
- une limite de dépense mensuelle posée sur le compte OpenAI, hors du code.

## Alternatives considered

- Comptes professeur : coupe l'abus à la source, mais contredit l'ADR 0002 et coûte des heures.
- Limitation de débit par adresse IP : contournable, et demande un stockage partagé entre les fonctions Vercel.
- Code professeur obligatoire : plus sûr, mais gêne les essais locaux de l'équipe.

## Consequences

- `TEACHER_ACCESS_CODE` doit être défini sur le déploiement public ; sinon la création de cours reste ouverte à tous, et seuls les plafonds par cours et la limite OpenAI protègent le budget.
- Un abuseur peut encore créer de nombreux cours avec le code professeur s'il le connaît : la limite de dépense OpenAI est le dernier filet, à poser avant la démo (axe 6).
- Un professeur légitime qui épuise ses 5 générations doit créer un nouveau cours.
