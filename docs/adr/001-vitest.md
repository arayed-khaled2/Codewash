# 001 Vitest comme outil de test

Date : 20/11/2026 — Statut : Acceptée

## Contexte
Le projet reçu n'avait aucun test. Le sujet impose une suite de tests lancée en une seule commande avant toute refacto. Le jeu est construit avec Vite et React.

## Décision
On utilise Vitest (`npm test`), avec :
- `@vitest/coverage-v8` pour le rapport de couverture (`npm run test:coverage`)
- `jsdom` et `@testing-library/react` pour afficher le jeu complet dans un faux navigateur pendant les tests

## Alternatives écartées
- **Jest** : très connu, mais il faut le configurer à part (Babel, JSX, modules ES), alors que Vitest réutilise directement la configuration de Vite.
- **Mocha + Chai** : il faut assembler plusieurs outils soi-même (assertions, mocks, couverture).

## Conséquences
- La configuration des tests est dans `vite.config.js`, au même endroit que le build.
- Les tests qui affichent le jeu commencent par `// @vitest-environment jsdom`.
- Le projet force `rolldown-vite` à la place de Vite : si une mise à jour de Vitest casse, regarder d'abord de ce côté.