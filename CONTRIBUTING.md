# Comment on travaille

## Organisation
- Une issue GitHub par tâche, créée à partir du registre de dette (`docs/DEBT.md`)
- Une branche par issue : `gh issue develop <numéro> --checkout --base main`
- Une PR par issue, qui se termine par `Closes #<numéro>` pour fermer l'issue au merge
- Si la PR corrige une entrée du registre, elle cite son numéro (`DEBT-XX`) et met à jour son statut dans `docs/DEBT.md`

## Commits
- Format : `type : description en français`
- Types :
  - `feat` : nouvelle fonctionnalité
  - `fix` : correction de bug
  - `refactor` : réorganisation du code sans changer le comportement
  - `test` : ajout ou modification de tests
  - `docs` : documentation
  - `ci` : intégration continue
  - `chore` : le reste (configuration, nettoyage)
- Un commit = une seule intention
- À partir du 24/11/2026, on écrit tout en français (commits, issues, commentaires). Les premiers commits sont en anglais.

## Avant de demander une relecture
Les quatre commandes doivent passer sans erreur :

```bash
npm run format:check
npm run lint
npm run build
npm run test:coverage
```

Si `format:check` échoue, lancer `npm run format` puis commiter les fichiers reformatés.

La couverture ne doit pas descendre sous les seuils de `vite.config.js`. Quand on ajoute des tests, on remonte les seuils.

## Relecture et merge
- Chaque PR doit être approuvée par l'autre membre de l'équipe avant d'être mergée
- On n'a pas les droits admin sur le repo Epitech, donc GitHub ne peut pas bloquer le merge : on applique la règle nous-mêmes
- Les PR #1 à #3 et #22 ont été mergées avant qu'on mette en place cette règle

## Intégration continue (CI)
- GitHub Actions n'est pas disponible sur l'organisation Epitech (pas de minutes)
- La CI (lint, format, build, tests et couverture) tourne sur un mirror privé : https://github.com/arayed-khaled2/Codewash/actions
- Pour pousser sur les deux repos d'un coup, chaque membre configure son `origin` :

```bash
git remote set-url --add --push origin git@github.com:EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-46.git
git remote set-url --add --push origin git@github.com:arayed-khaled2/Codewash.git
```

## Mesures
- `./scripts/measure.sh` refait toutes les mesures du registre de dette (complexité, duplication, vulnérabilités, taille des fichiers, graphe)
- On remesure après chaque grosse refacto pour garder la preuve avant/après

## CHANGELOG
- Chaque PR ajoute une ligne dans la section **Non publié** de `CHANGELOG.md` (Ajouté, Modifié, Corrigé ou Supprimé)
- La ligne cite l'issue (`#XX`) et l'item du registre (`DEBT-XX`) s'il y en a un
