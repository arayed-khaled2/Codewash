# 003 Tests de caractérisation avec snapshots

Date : 24/11/2026 — Statut : Acceptée

## Contexte
On doit refactorer le cœur du jeu (`handleSuccessHit`, 360 lignes) sans le casser. Personne ne sait exactement ce que le jeu est censé faire : il n'y a ni spécifications ni tests. En plus, le jeu utilise le hasard (choix des monstres, calculs) et le son.

## Décision
On écrit des tests de caractérisation : au lieu de vérifier si les valeurs sont « justes », ils enregistrent ce que le code renvoie aujourd'hui, avec `toMatchInlineSnapshot()`. On lance une fois `npx vitest run -u` pour remplir les valeurs, puis le test échoue si une refacto les change.

Pour que les tests soient fiables :
- `Math.random` est forcé à une valeur fixe
- le son est désactivé (jsdom ne sait pas jouer de l'audio)
- le localStorage est vidé avant chaque test

On teste à deux niveaux :
- les formules du combat dans `gameUtils.js`
- le combat dans le vrai jeu (`App` affiché dans jsdom, on clique et on répond comme un joueur)

## Alternatives écartées
- **Tester le comportement « correct »** : impossible sans spécification, et les bugs existants feraient échouer les tests dès le départ.
- **Tester à la main** : pas répétable, et rien ne prouve que rien n'a changé.

## Conséquences
- Ces tests figent aussi les bugs existants. Quand on corrige un bug, on met à jour le snapshot volontairement, et on l'explique dans la PR.
- Ne jamais lancer `-u` sans regarder ce qui change : on écraserait la référence sans s'en rendre compte.
- Afficher `App` exécute beaucoup de code. Une partie de la couverture vient de l'affichage, et ce code n'est pas vérifié.