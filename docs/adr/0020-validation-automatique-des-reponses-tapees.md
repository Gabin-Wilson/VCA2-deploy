# 0020. Mots fléchés et Astéroïdes : validation automatique et essais illimités

- Status: accepted
- Date: 2026-12-06
- Remplace en partie : ADR 0016 (« Un mot n'a qu'un essai »)

## Context

Dans « Mots fléchés », l'élève remplissait un mot puis le validait, avec un seul essai : une faute de frappe suffisait à perdre le mot, et le bouton « Valider le mot » coupait le jeu. Le produit veut qu'un mot juste se valide tout seul, qu'un mot faux ne fasse rien, et garder « Je ne sais pas » pour un élève bloqué. Il veut la même chose dans Astéroïdes : un nombre juste détruit l'astéroïde et vide le champ, un nombre faux ne fait rien. Le navigateur ne doit toujours pas recevoir une bonne réponse avant que l'élève ait répondu (invariant de `docs/architecture.md`).

## Decision

- **Essai** : dès qu'un mot est plein, le jeu l'envoie à `POST /api/play/attempt` (`tryTypedAnswer`, `src/lib/play/service.ts`). Le serveur le note comme une réponse tapée (même barème, temps compté depuis le début du travail sur le mot).
  - Juste : il est enregistré par `record_answer` exactement comme par `/api/play/answer`, et le verdict est renvoyé. Le mot passe en vert et se bloque.
  - Faux : rien n'est enregistré et la réponse est `{ "result": null }`, sans bonne réponse ni explication. L'élève corrige une lettre ; chaque orthographe n'est envoyée qu'une fois.
- **Astéroïdes** : le nombre tapé est essayé sur l'astéroïde le plus bas dès que l'élève marque une pause de `ASTEROID_CHECK_DELAY_MS` (450 ms), ou tout de suite avec « Tirer » ou Entrée. Juste, l'astéroïde explose et le champ se vide ; faux, le nombre reste dans le champ pour être corrigé. Un astéroïde qui touche la base reste un temps écoulé (ADR 0013).
- **Jeux concernés** : `RETRY_GAME_IDS` (`src/lib/config/game.ts`) : `asteroids` et `arrow-words`. Le serveur refuse un essai dans un autre jeu (400) et une question hors de la liste de la partie (404), puisqu'un essai faux ne passe pas par `record_answer`, qui faisait ce contrôle.
- **Contrat des mini-jeux** : `GameProps` reçoit `tryAnswer`, facultatif, fourni par le moteur aux seuls jeux de `RETRY_GAME_IDS`. Il résout le verdict quand la réponse est juste, `null` sinon. Sans lui, « Mots fléchés » envoie le mot plein une seule fois par `submitAnswer`, comme avant.
- **« Je ne sais pas »** : inchangé, un temps écoulé (ADR 0013) qui révèle le mot et compte comme une erreur.
- **Base** : aucun changement ; la clé unique de `answers` garde une seule réponse enregistrée par question.

## Alternatives considered

- Envoyer au navigateur une empreinte de chaque réponse pour vérifier sur place : avec quatre choix déjà dans la page, l'empreinte désignerait la bonne réponse sans que l'élève réponde.
- Enregistrer chaque essai faux : il faudrait changer `record_answer` et la clé unique de `answers`, et le classement compterait des erreurs qui n'en sont pas.

## Consequences

- Un élève peut essayer autant de réponses qu'il veut. Dans Mots fléchés, les lettres croisées et la longueur limitent les essais utiles. Dans Astéroïdes, essayer des nombres au hasard est possible mais coûte du temps, donc des points, et l'astéroïde finit par toucher la base.
- Un essai faux ne laisse aucune trace : ni dans le classement, ni dans « Réviser mes erreurs ».
- Le contrat des mini-jeux change à nouveau, de façon additive : `tryAnswer` est facultatif.
