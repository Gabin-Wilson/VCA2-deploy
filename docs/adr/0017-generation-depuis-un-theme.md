# 0017. Générer des questions à partir d'un simple thème

- Status: accepted
- Date: 2026-12-06

## Context

Jusqu'ici, la génération exigeait un document ou un texte collé, et le modèle ne devait rien inventer qui n'y figure pas. Beaucoup de professeurs veulent pourtant lancer une révision tout de suite sur un sujet du programme (« La photosynthèse, SVT, 5e ») sans chercher un PDF.

## Decision

- **Thème** : le panneau de génération commence par un champ « Thème du cours » (matière, thème, niveau ; `MAX_TOPIC_CHARS`). Il est prérempli avec le titre, la matière et le niveau du cours. Il suffit seul. Les documents et le texte collé deviennent facultatifs.
- **Entrée du modèle** : le thème part en tête, sur une ligne, entre balises `<sujet>`, sans balise fermante qui lui soit propre. Comme les documents, c'est une donnée, jamais une consigne.
- **Règles du prompt** : avec des documents, rien ne change. Les questions et les fiches portent uniquement sur leur contenu, et le thème oriente le choix des notions. Sans document, le modèle s'appuie sur des connaissances établies et enseignées au niveau indiqué, ou au plus probable. Il écarte les faits douteux, débattus ou trop pointus, et rédige moins de questions plutôt que de forcer un sujet trop étroit.
- **Coût** : une génération à partir d'un thème consomme un crédit comme les autres (`claim_generation_slot`).

## Alternatives considered

- Garder les documents obligatoires : c'est sûr, mais c'est un frein au premier usage.
- Faire rechercher des sources sur le web par le modèle : plus long, plus cher et plus fragile pour un projet de 24 heures.
- Un formulaire en trois champs (matière, thème, niveau) : plus rigide, alors qu'une seule ligne libre se remplit plus vite et que le modèle la comprend aussi bien.

## Consequences

- Sans document, l'exactitude repose sur les connaissances du modèle. La relecture par le professeur, déjà prévue, compte encore plus. Si le cours est publié, les questions sont visibles aussitôt, comme avant.
- Le thème prérempli part aussi avec les documents. Il ne fait qu'orienter, et le professeur peut le vider.
