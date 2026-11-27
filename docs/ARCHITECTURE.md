# Architecture

Vue d'ensemble du jeu en 5 minutes : les blocs, qui appelle qui, où vivent les données et où se trouvent les entrées/sorties.
Pour le détail des problèmes connus, voir le [registre de dette](DEBT.md). Pour les raisons de nos choix, voir les [ADR](adr/README.md).

## Le jeu en une phrase

Un enfant choisit un mini-jeu (lecture, calcul, mémoire, rythme…), répond à des défis pour battre des monstres, gagne de l'XP, des niveaux et des succès. Tout tourne dans le navigateur ou dans Electron, sans serveur : la sauvegarde est dans le `localStorage`.

## Les blocs

```mermaid
flowchart TD
    main[main.jsx] --> App[App.jsx<br/>état du jeu + règles]

    subgraph UI[Affichage - src/components]
        SkillCard[skills/SkillCard.jsx<br/>tous les mini-jeux]
        Drawers[drawers/<br/>menu, réglages, cosmétiques]
        Modals[modals/<br/>reset, bug report]
        Profile[profile/ProfileCard.jsx]
        Ui[ui/<br/>cœurs, toasts, images]
    end

    subgraph Logique[Logique pure - src/utils et src/constants]
        GameUtils[gameUtils.js<br/>XP, dégâts, monstres, défis]
        Achievements[achievementUtils.js<br/>succès]
        Constants[constants/<br/>données du jeu, succès, assets]
    end

    subgraph IO[Entrées / sorties]
        Storage[services/storage.js<br/>localStorage]
        Sound[utils/soundManager.js<br/>musique et bruitages]
        Speech[utils/speechRecognition.js<br/>micro]
    end

    App --> UI
    App --> Logique
    App --> IO
    SkillCard --> Constants
    SkillCard --> Sound
```

| Bloc | Rôle | Testé ? |
|---|---|---|
| `App.jsx` | Contient presque tout l'état (environ 26 `useState`) et les règles du jeu (`handleSuccessHit`, combats, profils). C'est le gros point faible (DEBT-01, DEBT-02) | Oui, par des tests de caractérisation qui affichent tout le jeu |
| `components/` | Affichage. `SkillCard.jsx` dessine tous les mini-jeux dans une seule fonction (DEBT-18) | En partie, à travers `App` |
| `utils/gameUtils.js`, `achievementUtils.js` | Calculs purs : XP, dégâts, choix des monstres, succès | Oui, tests unitaires |
| `constants/` | Données : liste des mini-jeux, défis par difficulté, succès, chemins des images | Indirectement |
| `services/storage.js` | Lecture et écriture de la sauvegarde | Oui |
| `utils/soundManager.js` | Musique et bruitages | En partie (le son est coupé dans les tests) |
| `utils/speechRecognition.js` | Micro du jeu de lecture, messages d'erreur pour le joueur | Oui, 100 % |
| `electron/main.cjs` | Ouvre la fenêtre de la version bureau | Non |

## Ce qui se passe pendant un combat

```mermaid
sequenceDiagram
    actor Enfant
    participant Card as SkillCard
    participant App as App.jsx
    participant Utils as gameUtils
    participant Save as localStorage

    Enfant->>Card: clique sur "Calculate!"
    Card->>App: onStartBattle
    App->>Utils: generateChallenge(type, difficulté)
    App-->>Card: défi à afficher
    Enfant->>Card: tape ou dit la réponse
    Card->>App: onMathSubmit / micro
    App->>Utils: dégâts, XP, niveau
    App->>Save: sauvegarde du profil
    App-->>Card: monstre touché, XP, succès
```

## Où vivent les données

- **En mémoire** : tout l'état est dans `App.jsx`. Il n'y a pas de store séparé.
- **Sur le disque** (`localStorage`) : profil actif, noms des profils, validation parentale, niveaux et stats de chaque profil, bordure choisie. La liste des clés est dans [DEBT.md, section 1](DEBT.md#où-sont-les-données).
- **Jamais sauvegardé** : la vie du joueur, le combat en cours, le volume.

Dans la version `.exe`, le `localStorage` est rangé par Electron dans le dossier de données de l'appli (sous Windows : `%APPDATA%\Level Up RPG\`).

## Les entrées / sorties

| Quoi | Où | Comment on le remplace dans les tests |
|---|---|---|
| Sauvegarde | `services/storage.js` (et encore quelques accès directs dans `App.jsx`) | jsdom fournit un faux `localStorage`, vidé avant chaque test |
| Son | `utils/soundManager.js` | `HTMLMediaElement.play` et `pause` remplacés par des fonctions vides |
| Micro | `utils/speechRecognition.js` | on passe un faux objet `win` aux fonctions |
| Hasard | `Math.random` dans `gameUtils.js` | `vi.spyOn(Math, 'random')` |
| Date | `new Date()` dans `App.jsx` | pas encore remplaçable (DEBT-08) |
| Réseau | reconnaissance vocale (serveurs Google), images de secours | non testé |

## Comment c'est vérifié

- `npm run check` lance la même chose que la CI : format, lint, build, tests et couverture.
- La CI tourne sur un mirror privé à chaque push (ADR 002), et bloque si la couverture descend sous les seuils (ADR 004).
- Le `.exe` n'est construit que sur un tag `v*` (ADR 005).

## Où ça doit aller ensuite

Le plan est dans [DEBT.md, section 5](DEBT.md#5-plan-dattaque). En résumé : sortir la date et le son de la logique (DEBT-08), découper `handleSuccessHit` (DEBT-02) puis `SkillCard` (DEBT-18), et sortir les textes pour la traduction (DEBT-11).