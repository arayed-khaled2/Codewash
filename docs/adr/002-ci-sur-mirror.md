# 002 CI sur un mirror privé

Date : 23/11/2026 — Statut : Acceptée

## Contexte
Le sujet impose une CI sur chaque PR (build, tests, lint, couverture). Sur le repo Epitech, GitHub Actions ne démarre pas : l'organisation n'a plus de minutes (« recent account payments have failed or your spending limit needs to be increased »). On n'a pas les droits pour changer ça.

## Décision
On garde le repo Epitech comme repo officiel (issues, PR, relectures, merges), et on pousse aussi le code sur un repo privé personnel : https://github.com/arayed-khaled2/Codewash. La CI tourne là-bas, sur toutes les branches.
Chaque membre configure son `origin` pour qu'un seul `git push` envoie sur les deux repos (voir `CONTRIBUTING.md`).

## Alternatives écartées
- **`act`** (lancer les workflows en local avec Docker) : utile pour tester, mais ça ne laisse aucune trace visible.
- **Hook `pre-push` seul** : vérifie avant chaque push, mais on ne peut pas montrer l'historique des résultats.
- **Pas de CI** : contraire au sujet.

## Conséquences
- On ne merge jamais sur le mirror, sinon les deux `main` divergent.
- Dans chaque PR, on met le lien du run vert du mirror.
- Les croix rouges du repo Epitech ne veulent pas dire que les tests échouent : le job n'a jamais démarré.
- Le compte gratuit a 2 000 minutes par mois. Les machines Windows comptent double, d'où l'ADR 005.