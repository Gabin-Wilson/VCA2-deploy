# Design system

Référence visuelle de la plateforme. Décision : ADR 0011. Les jetons vivent dans `src/app/globals.css` ; un composant n'écrit jamais une couleur, une police ou un rayon en dur, il passe par les classes Tailwind qui en dérivent (`bg-primary`, `text-on-answer`, `font-display`, `rounded-md`…).

Version de référence consultable, avec aperçus des composants : artifact « VCA2 » (design system) et page « Palettes VCA2 » (comparaison des palettes, curseur d'intensité, réponses cliquables).

## Principes

1. **Le pouce d'abord** : cibles de 44px au moins, 64px pour les réponses.
2. **Lisible sans la couleur** : difficulté en points, rang en chiffre, temps en secondes, coche ou croix après une réponse.
3. **Une action principale par écran** (`primary`).
4. **Flat** : aplats pleins, traits de 1px, coins de 4px au plus, aucune ombre ni dégradé ; survol et appui changent la couleur, jamais le relief.
5. **Projetable** : le classement en classe est toujours en thème sombre.

## Couleurs

Chaque jeton porte sa valeur claire et sombre (`light-dark()`). Le choix du thème (Clair, Sombre, Système) se fait dans le menu de compte de l'en-tête ; la barre de jeu garde un bouton soleil/lune. Le choix est retenu dans le navigateur (`vca2:theme`) ; « Système », ou sans choix, suit l'appareil. Un script en tête de page (`src/components/layout/theme.ts`) pose `data-theme` sur `<html>` avant l'affichage, pour éviter tout flash. Plus généralement, `data-theme="dark"` ou `data-theme="light"` sur un élément le force pour ce sous-arbre. Les jetons sont redéclarés sur `[data-theme]` : Tailwind compile `light-dark()` en variables résolues là où le jeton est déclaré, sans quoi un sous-arbre forcé garderait les valeurs de la racine.

| Jeton                                                                | Usage                                                                                   |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `background`, `card`, `muted`                                        | Fond de page, surfaces, surfaces secondaires.                                           |
| `foreground`, `muted-foreground`                                     | Texte principal et secondaire.                                                          |
| `border`, `border-strong`                                            | Trait décoratif ; bordure des champs et contrôles (3:1).                                |
| `primary`, `primary-strong`, `primary-soft`, `on-primary`            | Action principale, survol, mise en avant (ma ligne, rail du minuteur), texte dessus.    |
| `secondary`, `on-secondary`                                          | Couleur de jeu : séries, tuiles des mini-jeux.                                          |
| `accent`, `on-accent`                                                | Ambre : 1re place, récompenses. En aplat uniquement.                                    |
| `success`, `warning`, `danger` et leurs `*-soft`, `on-*`             | Signaux : bandeaux de retour, badges de difficulté, suppression, réponse fausse.        |
| `answer-a` … `answer-d`, `on-answer`                                 | Fond des quatre réponses et leur texte.                                                 |
| `answer-a-key` … `answer-d-key`, `on-answer-key`                     | Pastille de la lettre (C utilise `on-accent`).                                          |
| `podium-silver`, `podium-bronze`                                     | 2e et 3e place (texte `on-accent`).                                                     |

Tous les couples texte/fond atteignent 4,5:1 dans les deux thèmes. La palette est à 65 % entre une version douce et une version vive (ADR 0011) : pour la régler, recalculer les deux thèmes et revérifier les contrastes plutôt que retoucher une couleur isolée.

## Typographie

- **Nunito** (`font-sans`, par défaut) : tout le texte. 16px minimum pour le texte courant, 700 pour les questions et les réponses.
- **Fredoka** (`font-display`) : titres, scores, rangs, lettres des réponses. Jamais pour un paragraphe.
- Scores et classements en chiffres tabulaires (`tabular-nums`).

## Formes et mouvement

- Rayons : `rounded-sm` (2px, badges), `rounded-md` (4px, tout le reste), `rounded-full` réservé aux pastilles rondes (lettre, rang, points).
- Transitions de couleur de 150ms ; rien n'anime la taille. `prefers-reduced-motion` coupe la chute des réponses (déjà géré dans `globals.css`).

## Mise en page

- **Page** (`src/components/layout/page.tsx`) : `<Page>` affiche l'en-tête du site (`site-header.tsx` : logo vers l'accueil, « Bibliothèque » et le menu de compte, un bouton rond de 44px, initiale du compte ou icône de personne, qui ouvre un menu Popover : Mes cours, thème, déconnexion, ou Se connecter et Créer un compte) puis le contenu, avec la largeur et les marges communes (`default` 72rem, `reading` 48rem pour une fiche, `narrow` 36rem pour un formulaire seul, `wide` pour la projection, `full` pour la page d'un cours) ; `<PageHeader>` donne le titre, le sur-titre, la description, les badges et les actions.
- **Plein écran** : la partie en cours, la révision et le classement projeté n'utilisent pas `<Page>`, donc n'ont pas d'en-tête de site ; ils ont leur propre barre (retour, nom du jeu, thème). L'en-tête n'est pas masqué en CSS : Next garde les pages quittées dans le DOM, cachées, et un marqueur laissé par un jeu masquerait l'en-tête des pages suivantes.
- **Accueil** : le slogan, le champ du code avec « Rejoindre », « Se connecter » et « Bibliothèque ». Rien d'autre.
- **Page d'un cours** : pleine largeur. Les jeux sont de grandes cartes illustrées en grille (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`) ; un clic sélectionne la carte (bordure `primary`) et son classement, « Jouer » dans la carte lance la partie. Le classement est un panneau `bg-card` collé au bord droit, bordé à gauche, collant, avec une liste déroulante (Global ou un jeu). Le choix des niveaux et l'étoile de favori sont en tête.
- **Bibliothèque** : cartes avec l'image de couverture (`CourseCover` : l'image choisie par le propriétaire, sinon l'illustration de la matière, toujours en 4:3), badges, titre, auteur, compteurs, actions, et l'étoile de favori ; le titre de page est masqué visuellement (`sr-only`), sans paragraphe d'introduction.
- **Deux colonnes** sur grand écran dès qu'un écran a un contenu principal et un complément : partie et classement du jeu, onglets et publication (page de gestion du cours, en largeur `wide` : onglets « Documents et IA », « Bibliothèque » (si le cours en a une), « Questions », « Notions », publication (case « Rendre public » et bouton « Enregistrer », qui publie le cours) et QR code toujours visibles à droite), cours et bibliothèque (« Mes cours »), classement et QR code (projection). Une seule colonne sous 1024px, le complément passe dessous. Les grilles commencent par `grid-cols-1` pour qu'un contenu large n'élargisse jamais la page sur téléphone.

## Composants

- `Button`, `Card`, `Input` / `Field`, `Badge` / `DifficultyBadge` : `src/components/ui/`. `DifficultyBadge` affiche « Niv. n » (0 à 10) au ton de sa bande : 0 à 3 `success`, 4 à 6 `warning`, 7 à 10 `danger` (`DIFFICULTY_BANDS`).
- **Illustrations** (`src/components/illustrations/`) : SVG plats maison, un par mini-jeu (`GameIllustration`) et par matière (`SubjectIllustration`), au format 4:3 (`viewBox` 160×120, `aria-hidden`) : un fond teinté (`primary-soft`, `success-soft`, `warning-soft`, `danger-soft` ; nuit forcée en sombre pour Astéroïdes), un halo clair derrière l'objet principal (`Halo`), l'objet en deux ou trois aplats pour le volume, et quelques éclats (`Sparkle`) et aux seules couleurs des jetons (`fill-*`) ; une image par défaut pour un jeu ou une matière inconnus. `CourseCover` montre à la place l'image de couverture d'un cours quand il en a une (cadre 4:3, `object-cover`) ; l'onglet « Bibliothèque » du cours en donne l'aperçu sur une carte identique à celle de la bibliothèque. Ce sont des `Record` typés : ajouter un jeu ou une matière sans image ne compile pas.
- **Étoile de favori** (`FavoriteButton`, `src/components/favorites/`) : bouton de 44px, étoile pleine `accent` si favori, `aria-pressed`, libellé « Ajouter « titre » aux favoris ».
- **Fiches imprimables** : `src/components/lessons/printable-sheet.tsx`, une page A4 par fiche, toujours en thème clair (`data-theme="light"`) : bandeau `primary` avec le logo, le cours et « Fiche n/total », « L'essentiel », « À retenir » en cartes numérotées aux couleurs des réponses, « Exemple » (`primary-soft`) et « Piège fréquent » (`warning-soft`) côte à côte, et en pied de page le lien et le QR code des jeux. `PrintToolbar` (« Télécharger en PDF », qui ouvre l'impression) n'est jamais imprimée ; `@media print` dans `globals.css` fixe le format A4, garde les couleurs et met chaque fiche sur sa page.
- **Réponses** : `src/components/ui/answer.tsx`, partagé par les mini-jeux à choix ; Astéroïdes, à saisie, affiche le bandeau de verdict puis l'explication et la leçon (`AnswerFeedback`). `answerState(index, phase)` donne l'état de chaque réponse (`idle`, `pending`, `correct`, `wrong`, `dimmed`) : la bonne réponse passe en vert plein (`success`) avec une coche, la mauvaise réponse touchée en rouge plein (`danger`) avec une croix, les autres s'estompent ; `answerClasses` les couleurs ; `AnswerContent` la lettre, le texte et la coche ou la croix. La bonne réponse n'est connue qu'après la réponse du serveur (`phase.revealed`), conformément aux invariants de `docs/architecture.md`.
- **Choix de difficulté** : `DifficultyPicker` (`src/components/ui/difficulty-picker.tsx`), un seul curseur à deux poignées (minimum et maximum, de 0 à 10 ; chaque poignée est un `<input type="range">` natif superposé dont seule la poignée capte le pointeur, une poignée s'arrête sur l'autre) avec la bande choisie en `primary`, et une ligne « Niv. a à b ». Il émet la liste continue des niveaux. Utilisé par le panneau de génération et la page du cours.
- **Badge de format** : `Badge` neutre « Nombre » ou « Mot » à côté du badge de difficulté sur chaque question de la liste du professeur ; rien pour une phrase (cas courant).
- **Tuiles de jeu** : une par mini-jeu proposé (quiz chrono, astéroïdes, mots fléchés) ; un jeu masqué ou sans assez de questions compatibles n'a pas de tuile. Astéroïdes (`src/games/asteroids/`) remplace les quatre réponses par un champ de saisie numérique, avec les mêmes jetons et la même cible de 44px.
- **Grille de mots fléchés** : cases carrées bordées `border-strong` sur fond `card`, cases vides transparentes ; la case de départ porte le numéro et la flèche (→ horizontal, ↓ vertical) ; le mot actif en `primary-soft` bordé de `primary`, la case du curseur en `card` bordée de `primary-strong` ; un mot trouvé passe en vert plein (`success`), un mot raté ou abandonné en rouge plein (`danger`) avec les bonnes lettres. La définition active est au-dessus de la grille, la liste des définitions (horizontal, vertical) en dessous, avec coche ou croix.
- **Écran de jeu** : le jeu prend le plus de place possible : cadre jusqu'à 96rem de large, classement réduit à 20rem à droite sur grand écran, marges et padding de carte resserrés ; Quiz chrono agrandit l'énoncé et les réponses (jusqu'à `text-4xl` et 9rem de haut), Mots fléchés des cases jusqu'à 4,5rem, Astéroïdes une zone de 60 % de la hauteur d'écran.
- **Scènes de jeu** : « Astéroïdes » se joue dans un espace toujours sombre (`data-theme="dark"` sur la zone de jeu) : étoiles dont certaines scintillent, planète à anneau (`secondary`, `accent`), des astéroïdes ronds à peine bosselés (`answer-d`, ombre et reflet en aplats, cratères), chacun portant sa question et traînant une flamme (`danger`, `accent`), jusqu'à trois à la fois dans trois couloirs, leur taille suivant la largeur de la zone (`cqw`) ; une base planète (`primary`) avec dômes (`secondary`) et canon. Le plus bas est la cible : anneau pointillé `accent`, et sa question répétée en grand dans l'encadré « Cible » sous la zone, avec le temps avant l'impact. Au tir, un laser (`accent`) part du canon vers la cible. Touché, l'astéroïde passe en vert et explose (étoile `accent`, éclats) ; s'il atteint la base, il passe en rouge, une explosion frappe la base sous son couloir et la scène tremble. Le jeu ne s'arrête jamais : un nombre juste détruit l'astéroïde et vide le champ, un nombre faux ne fait rien (il reste à corriger, ADR 0020) ; chaque verdict tient en une ligne sous le champ (« Détruit ! +120 pts », « Touché ! C'était 42. »), et les explications arrivent toutes à la fin, dans le récapitulatif « Vague terminée » (erreurs d'abord, expliquées ; bonnes réponses avec l'explication dépliable). Décor en aplats, `aria-hidden` ; avec le mouvement réduit, rien ne bouge et le décor reste.
- **Onglets** (`src/components/ui/tabs.tsx`) : motif ARIA des onglets (flèches, Début, Fin) ; tous les panneaux restent rendus, cachés quand inactifs, pour garder la saisie d'un formulaire en changeant d'onglet. Sur téléphone la barre défile et garde l'onglet actif visible.
- **Classement** : pastilles de rang or, argent, bronze ; ma ligne sur `primary-soft` avec la mention « (toi) » ; badge « En direct ».

## Icônes

SVG inline (tracés Lucide), `aria-hidden` à côté d'un texte. Pas d'emoji dans l'interface.
