# 0006. Lecture des documents, dépôt direct et QR code

- Status: accepted
- Date: 2026-12-05

## Context

Les documents arrivent en PDF, images, Word, PowerPoint et texte (ADR 0003), jusqu'à 10 Mo. Une fonction Vercel limite la taille des requêtes, et les fichiers Word et PowerPoint ne sont pas lus par le modèle. Le professeur doit aussi partager le lien élève sur un projecteur ou un téléphone.

## Decision

- Les PDF et les images sont envoyés tels quels au modèle, qui lit aussi les schémas ; le texte et le Markdown sont lus en UTF-8.
- Les fichiers `.docx` et `.pptx` sont convertis en texte par `officeparser`, avec des limites de décompression en configuration contre les archives piégées et une troncature du texte extrait.
- Le navigateur dépose chaque document directement dans le bucket privé Supabase Storage par une URL signée délivrée par le serveur après contrôle du jeton d'administration ; la route d'enregistrement vérifie ensuite le fichier.
- Le QR code du lien élève est généré côté serveur avec `qrcode`.

## Alternatives considered

- Téléversement par une route Next.js : plus simple, mais plafonné par la taille de requête des fonctions Vercel.
- Extraire soi-même le texte des PDF : perd les schémas et les images (ADR 0003).
- Convertir Word et PowerPoint en PDF : demande un outil externe absent de Vercel.
- Écrire un lecteur Office maison : analyse de format non fiable, à confier à une bibliothèque éprouvée.

## Consequences

- Deux dépendances ajoutées : `officeparser` et `qrcode`.
- Les fichiers ne transitent pas par les fonctions Vercel au dépôt, mais la génération relit chaque document depuis le stockage.
- Un texte Word ou PowerPoint très long est tronqué : les questions ne couvrent que le début.
- La conversion de certains `.pptx` complexes peut perdre du contenu ; le professeur relit les questions (ADR 0003).
