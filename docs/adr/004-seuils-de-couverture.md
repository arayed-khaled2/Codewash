# 004 Seuils de couverture en cliquet

Date : 23/11/2026 — Statut : Acceptée

## Contexte
Le sujet demande que la CI bloque si la couverture passe sous un seuil. Au départ, la couverture était de 3,84 % des lignes : impossible de fixer tout de suite un seuil élevé comme 80 %.

## Décision
Les seuils de `vite.config.js` sont fixés à la couverture actuelle, arrondie vers le bas. À chaque PR qui ajoute des tests, on les remonte. La couverture ne peut donc que monter.

Évolution :

| PR | Lignes couvertes | Seuils (instructions / branches / fonctions / lignes) |
|---|---|---|
| #22 rapport de couverture | 3,84 % | 3 / 1 / 3 / 3 |
| #23 tests du combat | 52,6 % | 50 / 42 / 46 / 52 |

## Alternatives écartées
- **Seuil fixe élevé dès le départ** : la CI serait rouge en permanence, donc ignorée.
- **Pas de seuil** : la couverture pourrait baisser sans que personne ne le voie.

## Conséquences
- Baisser un seuil doit être justifié dans la PR et noté dans `docs/DEBT.md`, comme le demande le sujet.
- La règle du sujet (100 % du code ajouté, 80 % du code modifié) n'est vérifiée par aucun outil : on la contrôle pendant la relecture des PR.