# 006 — Traduction avec des fichiers JSON et un petit module maison

Date : 27/11/2026 — Statut : Acceptée

## Contexte

Tous les textes du jeu étaient écrits en anglais directement dans le code (DEBT-11). Le sujet demande un bouton dans le menu principal pour changer de langue, une deuxième langue, et surtout que **les traductions suivantes soient triviales à ajouter**, sans rien coder en dur.

Le jeu est utilisé par des enfants et des enseignants. La personne qui ajoutera la prochaine langue ne sera pas forcément développeuse.

## Décision

- Chaque langue est **un fichier JSON** dans `src/i18n/locales/` (`en.json`, `fr.json`). Le code de la langue est le nom du fichier.
- Les fichiers sont **chargés automatiquement** par Vite (`import.meta.glob`). Ajouter une langue = ajouter un fichier. Le menu des langues se remplit tout seul à partir de `_meta.name` et `_meta.flag`.
- Un **petit module maison** (`src/i18n/i18n.js`, une soixantaine de lignes) fait la recherche des textes, l'insertion des paramètres (`{level}`) et le secours :
  langue choisie → anglais → texte des constantes → clé brute (pour repérer un oubli).
- La langue est fournie à tout le jeu par `I18nProvider` (contexte React) et lue avec le hook `useTranslation()`.
- La langue choisie est **sauvegardée** (`language_v1` dans le localStorage, via `services/storage.js`). Au premier lancement, on prend la langue du navigateur si on l'a, sinon l'anglais.
- **L'anglais est la langue de référence.** Un test vérifie que chaque langue a exactement les mêmes clés et les mêmes paramètres que `en.json` : un texte oublié rend la CI rouge.
- Le contenu du jeu (succès, matières, bordures) reste décrit en anglais dans `src/constants/`. Sa traduction est cherchée par identifiant (`achievements.ouch.name`), avec le texte anglais des constantes comme secours (`src/i18n/content.js`). Un nouveau succès s'affiche donc en anglais tant qu'il n'est pas traduit, au lieu de casser l'écran.

## Ce qui n'est pas traduit, exprès

- **Les mots à lire et à écrire** des mini-jeux restent en anglais. C'est du contenu pédagogique, pas de l'interface, et le micro écoute en anglais (`SPEECH_LANG = 'en-US'`). Les traduire demanderait de nouvelles listes de mots par niveau et un micro réglé sur la langue : c'est une autre feature.
- **Les noms des monstres et des thèmes** (Creeper, Minecraft, Pokemon…) sont des noms propres liés aux thèmes (DEBT-10). Voir DEBT-28.

## Alternatives écartées

- **i18next + react-i18next** : la solution standard, très complète (pluriels, formats de dates, chargement à la demande). Écartée parce qu'elle ajoute deux dépendances et une configuration pour un besoin simple (environ 250 textes, pas de pluriels compliqués), et qu'on a déjà 36 vulnérabilités à gérer (DEBT-16). Si les besoins grandissent, la migration est simple : nos fichiers JSON ont déjà le format attendu par i18next.
- **Un fichier JavaScript par langue** : plus souple, mais une personne non développeuse risque de casser la syntaxe. Le JSON est plus simple et se valide avec n'importe quel outil.
- **Détecter la langue seulement avec le navigateur, sans bouton** : le sujet demande un bouton, et un enseignant doit pouvoir choisir la langue de la classe.

## Conséquences

- Pour ajouter une langue : suivre [AJOUTER_UNE_LANGUE.md](../AJOUTER_UNE_LANGUE.md).
- Pour ajouter un texte dans le code : l'ajouter dans **tous** les fichiers de `locales/` et utiliser `t('ma.cle')`. Sinon le test de parité échoue.
- Les composants doivent utiliser `useTranslation()`. Sans `I18nProvider` (par exemple dans un test qui affiche un composant seul), ils restent en anglais sans planter.
