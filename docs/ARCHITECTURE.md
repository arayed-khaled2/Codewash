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
        Quiz[games/TriviaGame.jsx<br/>quiz]
    end

    subgraph Logique[Logique pure - src/logic, src/utils et src/constants]
        GameUtils[gameUtils.js<br/>XP, dégâts, monstres, défis]
        Combat[logic/combat.js<br/>coup réussi, XP, niveaux, badges]
        Hasard[utils/hasard.js<br/>tirages au hasard]
        QuizLogique[logic/quiz.js<br/>déroulement du quiz]
        Achievements[achievementUtils.js<br/>succès]
        Constants[constants/<br/>données du jeu, succès, assets]
    end

    subgraph IO[Entrées / sorties]
        Storage[services/storage.js<br/>localStorage]
        Sound[utils/soundManager.js<br/>musique et bruitages]
        Speech[utils/speechRecognition.js<br/>micro]
        Bugs[services/bugReport.js<br/>rapports de bug]
        Trivia[services/trivia.js<br/>questions du quiz]
    end

    App --> UI
    App --> Logique
    App --> IO
    App --> I18n[i18n/<br/>traduction en / fr]
    SkillCard --> Constants
    SkillCard --> Sound
```

| Bloc | Rôle | Testé ? |
|---|---|---|
| `App.jsx` | Contient presque tout l'état (environ 26 `useState`) et les règles du jeu (combats, profils). Depuis l'issue #13, les calculs d'un coup réussi sont dans `logic/combat.js` : `App.jsx` ne fait plus que jouer les sons et animations. Il reste le gros point faible (DEBT-01) | Oui, par des tests de caractérisation qui affichent tout le jeu |
| `components/` | Affichage. `SkillCard.jsx` dessine tous les mini-jeux dans une seule fonction (DEBT-18) | En partie, à travers `App` |
| `utils/gameUtils.js`, `achievementUtils.js` | Calculs purs : XP, dégâts, choix des monstres, succès | Oui, tests unitaires |
| `logic/combat.js` | Coup réussi, mort, stats de victoire : fonctions pures qui renvoient la nouvelle compétence et des événements (#13) | Oui, 100 % |
| `utils/hasard.js` | Tirages au hasard, avec un paramètre `hasard` remplaçable dans les tests (#12) | Oui, 100 % |
| `constants/` | Données : liste des mini-jeux, défis par difficulté, succès, chemins des images | Indirectement |
| `services/storage.js` | Lecture et écriture de la sauvegarde | Oui |
| `utils/soundManager.js` | Musique et bruitages | En partie (le son est coupé dans les tests) |
| `utils/speechRecognition.js` | Micro du jeu de lecture, messages d'erreur pour le joueur | Oui, 100 % |
| `services/preload.js`, `components/DemarrageDuJeu.jsx` | Écran de chargement : précharge les images du démarrage, affiche le pourcentage et le temps restant (ADR 008) | Oui |
| `services/bugReport.js`, `services/errorLog.js` | Construction et envoi des rapports de bug, journal des dernières erreurs (ADR 007) | Oui, avec un test de bout en bout sur un vrai serveur |
| `services/trivia.js`, `logic/quiz.js`, `components/games/` | Quiz : questions de l'API Open Trivia DB (questions de secours sans Internet) et déroulement d'une partie en fonctions pures. En dehors de `SKILL_DATA`, donc sans niveau ni succès (ADR 009) | Oui, 100 % des lignes |
| `i18n/` | Traduction anglais / français : textes dans `i18n/locales/*.json`, `useTranslation()`, menu `ui/LanguageMenu.jsx` (ADR 006) | Oui, un test vérifie que les langues ont les mêmes clés |
| `electron/main.cjs` | Ouvre la fenêtre de la version bureau | Non |

## Ce qui se passe pendant un combat

```mermaid
sequenceDiagram
    actor Enfant
    participant Card as SkillCard
    participant App as App.jsx
    participant Utils as logic/combat.js
    participant Save as localStorage

    Enfant->>Card: clique sur "Calculate!"
    Card->>App: onStartBattle
    App->>Utils: generateChallenge(type, difficulté)
    App-->>Card: défi à afficher
    Enfant->>Card: tape ou dit la réponse
    Card->>App: onMathSubmit / micro
    App->>Utils: appliquerCoupReussi(compétence)
    Utils-->>App: nouvelle compétence + événements
    App->>App: sons et animations selon les événements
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
| Son | `utils/soundManager.js`, appelé par `App.jsx` (`jouerLesEvenements`), jamais par la logique depuis la #13 | `HTMLMediaElement.play` et `pause` remplacés par des fonctions vides |
| Micro | `utils/speechRecognition.js` | on passe un faux objet `win` aux fonctions |
| Rapports de bug | `services/bugReport.js` (fetch, téléchargement, mail) | on passe de faux outils à `envoyerRapport`, ou on démarre le vrai serveur `scripts/bug-report-receiver.mjs` |
| Hasard | `utils/hasard.js`, et un paramètre `hasard` dans `gameUtils.js` et `logic/combat.js` (#12) | on passe un faux hasard, par exemple `() => 0`. Les tests d'App figent encore `Math.random` |
| Date | `dateDuJour(maintenant)` dans `achievementUtils.js` (#12) | on passe une fausse date |
| Questions du quiz | `services/trivia.js` (fetch vers opentdb.com, attente de 5 s, hasard) | on passe de faux `envoyer`, `attendre` et `hasard` à `chargerQuestions` |
| Réseau | reconnaissance vocale (serveurs Google), images de secours | non testé |

## Comment c'est vérifié

- `npm run check` lance la même chose que la CI : format, lint, build, tests et couverture.
- La CI tourne sur un mirror privé à chaque push (ADR 002), et bloque si la couverture descend sous les seuils (ADR 004).
- Le `.exe` n'est construit que sur un tag `v*` (ADR 005).

## Où ça doit aller ensuite

Le plan est dans [DEBT.md, section 5](DEBT.md#5-plan-dattaque). En résumé : la date, le hasard et le son sont sortis de la logique (DEBT-08, #12 et #13), et `handleSuccessHit` est découpé (DEBT-02, #13). Restent `SkillCard` (DEBT-18) et les textes pour la traduction (DEBT-11).