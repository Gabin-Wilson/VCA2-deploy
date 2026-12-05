# 0011. Design system flat, palette intermédiaire

- Status: accepted
- Date: 2026-12-05

## Context

L'interface utilisait les couleurs par défaut du gabarit (indigo, gris neutres, police Geist) sans direction visuelle. La plateforme sert trois contextes : le jeu sur téléphone, la gestion du cours par le professeur et le classement projeté en classe. Il fallait une identité ludique mais lisible, des contrastes accessibles et un retour clair après chaque réponse.

## Decision

L'équipe adopte le design system décrit dans `docs/design-system.md` :

- **Style flat** : aplats pleins, traits de 1px, coins de 4px au plus, aucune ombre ni dégradé. Les états changent la couleur, jamais le relief.
- **Palette à 65 %** entre une version douce (pastel) et une version vive : bleu, violet, ambre, fond blanc cassé. Chaque couleur est mélangée en OKLab, puis ajustée en clarté jusqu'à 4,5:1 pour le texte.
- **Réponses A à D** en quatre couleurs fixes. Après validation par le serveur, la bonne réponse passe en vert plein avec une coche, la mauvaise réponse touchée en rouge plein avec une croix, les autres s'estompent.
- **Polices** : Nunito pour le texte, Fredoka pour les titres, les scores et les lettres des réponses, chargées par `next/font/google`.
- **Thèmes** : clair et sombre selon l'appareil ; le classement projeté est toujours sombre (`data-theme="dark"`).

## Alternatives considered

- Palette vive d'origine (bleu #2563EB, violet, or) : jugée trop tape-à-l'œil.
- Palette pastel : jugée trop pâle.
- Quatre autres palettes (sauge, bleu nuit, terracotta, pétrole) : présentées sur les mêmes écrans, non retenues.
- Bonne réponse dans sa propre couleur, en version vive : essayée, puis abandonnée. Sans bandeau « Raté », une réponse orange ou brune se confondait avec le rouge de l'erreur ; le vert, absent des quatre couleurs de réponse, ne se confond avec rien.

## Consequences

- Les jetons de couleur, de police et de rayon sont dans `src/app/globals.css` ; les composants n'utilisent que les classes Tailwind qui en dérivent.
- `primary-foreground` et `danger-foreground` deviennent `on-primary` et `on-danger`.
- Les trois mini-jeux partagent `src/components/ui/answer.tsx` pour l'affichage des réponses ; un nouveau mini-jeu doit l'utiliser.
- Pas de nouvelle dépendance : les icônes sont des SVG inline (tracés Lucide), les polices passent par `next/font`.
