# Ajouter une langue

Ce guide explique comment ajouter une nouvelle langue au jeu, par exemple l'espagnol. Il n'y a **aucun code à écrire** : tout se passe dans un fichier de textes.

Temps estimé : 1 à 2 heures pour traduire, 5 minutes pour le reste.

## 1. Copier le fichier anglais

Dans `src/i18n/locales/`, copier `en.json` et nommer la copie avec le **code de la langue** (2 lettres) :

| Langue | Nom du fichier |
|---|---|
| Espagnol | `es.json` |
| Allemand | `de.json` |
| Italien | `it.json` |
| Arabe | `ar.json` |

Le nom du fichier est important : c'est lui qui sert à reconnaître la langue du navigateur.

## 2. Remplir le nom de la langue

Tout en haut du fichier, changer `_meta` :

```json
"_meta": { "name": "Español", "flag": "🇪🇸" },
```

- `name` : le nom de la langue **dans cette langue** (c'est ce qui s'affiche dans le menu).
- `flag` : un drapeau (emoji), facultatif.

## 3. Traduire les textes

Traduire **uniquement ce qui est à droite** des deux-points. Ne jamais toucher à ce qui est à gauche.

```json
"settings": {
    "title": "Ajustes",
    "music": "Volumen de la música"
}
```

Trois règles :

1. **Garder les mots entre accolades tels quels.** Dans `"LEVEL {level} REACHED!"`, `{level}` sera remplacé par un nombre. On peut le déplacer dans la phrase, mais pas le traduire : `"¡NIVEL {level} ALCANZADO!"`.
2. **Garder les guillemets et les virgules.** Un guillemet `"` dans un texte s'écrit `\"`.
3. **Deux textes à adapter plutôt qu'à traduire mot à mot** :
   - `reset.confirmWord` : le mot que l'enfant doit taper pour effacer sa progression (`BORRAR`).
   - `parental.answer` : le nom de l'objet sur l'image du contrôle parental, une disquette (`DISQUETE`).

## 4. Vérifier

```bash
npm test
```

Les tests vérifient automatiquement que la nouvelle langue :
- a exactement les mêmes textes que l'anglais (aucun oubli, aucun en trop) ;
- n'a aucun texte vide ;
- garde les mêmes `{paramètres}`.

Si un test échoue, son message dit quelle clé corriger, par exemple `es settings.music`.

Ensuite, lancer le jeu (`npm run dev`), cliquer sur le bouton 🌐 en haut à droite : la nouvelle langue est dans la liste.

## 5. Proposer la langue

Créer une branche, commiter le fichier et ouvrir une PR (voir [CONTRIBUTING.md](../CONTRIBUTING.md)). Ajouter une ligne dans `CHANGELOG.md` : `- Traduction en espagnol (#XX)`.

## Pour les développeurs : ajouter un texte dans le jeu

1. Ajouter la clé dans **tous** les fichiers de `src/i18n/locales/` (le test de parité le vérifie).
2. Dans le composant :

```jsx
import { useTranslation } from '../../i18n/useTranslation';

const MonComposant = () => {
    const { t } = useTranslation();
    return <h2>{t('settings.title')}</h2>;
};
```

Pour le contenu du jeu (succès, matières, bordures), utiliser les fonctions de `src/i18n/content.js`. Elles retombent sur le texte anglais des constantes si la traduction manque.

Les raisons de ces choix sont dans l'[ADR 006](adr/006-traduction.md).
