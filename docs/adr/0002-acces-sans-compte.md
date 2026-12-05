# 0002. Accès sans compte : lien d'administration et pseudo

- Status: accepted, amended by 0008 (comptes professeurs ; les élèves restent sans compte)
- Date: 2026-12-05

## Context

Le professeur doit pouvoir créer un cours et le gérer, les élèves doivent pouvoir rejoindre une partie en quelques secondes depuis leur téléphone. Construire une authentification prend plusieurs heures sur les 24 disponibles et ajoute de la friction pendant la démo.

## Decision

Aucun compte utilisateur. À la création d'un cours, le professeur reçoit un lien d'administration contenant un jeton secret, long et aléatoire. Les élèves rejoignent le cours par un lien public contenant un code de partage, puis saisissent un pseudo ; leur identité de joueur est conservée dans le navigateur.

## Alternatives considered

- Compte professeur seulement (lien magique par e-mail) : retrouve ses cours, mais demande l'envoi d'e-mails et un parcours de connexion.
- Comptes pour tous : progression conservée entre appareils, mais le plus long à construire et inutile pour une démo.

## Consequences

- Entrée immédiate pour les élèves, aucune donnée personnelle collectée.
- Quiconque possède le lien d'administration contrôle le cours : il ne doit pas être partagé, et un lien perdu ne se récupère pas.
- Un élève qui change d'appareil ou vide son navigateur redevient un nouveau joueur.
- Les pseudos ne sont pas vérifiés : un pseudo doit être unique dans un cours, et le professeur doit pouvoir retirer un joueur si un filtrage devient nécessaire.
- L'ajout de comptes plus tard demandera un nouvel ADR et le rattachement des cours existants.
