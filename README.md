# CodeWash – Level Up RPG

Jeu éducatif (lecture, calcul, mémoire…) pour enfants, fait en React + Vite et packagé avec Electron pour Windows.
Ce dépôt est nettoyé en suivant le protocole Code Wash Inc. : voir le [registre de dette](docs/DEBT.md).

## Démarrage rapide

| Système | Commande (depuis la racine du projet) |
|---|---|
| Linux, macOS, WSL | `./scripts/setup.sh` |
| Windows (PowerShell) | `powershell -ExecutionPolicy Bypass -File scripts\setup.ps1` |

Le script vérifie la version de Node, installe les dépendances et affiche les commandes utiles.
Ensuite : `npm run dev`, puis ouvrir l'adresse affichée (en général http://localhost:5173).

## Prérequis

- [Node.js](https://nodejs.org/) **22.12 ou plus** (la version est écrite dans `.nvmrc`, la CI utilise la même)
  - avec nvm : `nvm install && nvm use`
  - sous Windows : `winget install OpenJS.NodeJS.LTS`
- npm (fourni avec Node)
- git

Pourquoi 22 : Vite demande au moins 20.19, et Vitest 5 demande 22.12 (voir DEBT-23).

## Installation à la main

```bash
nvm use      # ou vérifier que node -v affiche v22 ou plus
npm ci       # installe exactement les versions du package-lock.json
```

## Commandes

| Commande | Ce qu'elle fait |
|---|---|
| `npm run dev` | Lance le jeu dans le navigateur (serveur Vite) |
| `npm run electron:dev` | Construit puis lance la version bureau (Electron) |
| `npm run electron:build` | Construit le `.exe` portable Windows dans `release/LevelUpRPG-Portable.exe` |
| `npm test` | Lance tous les tests |
| `npm run test:coverage` | Lance les tests avec le rapport de couverture (ouvrir `coverage/index.html`) |
| `npm run lint` | Vérifie le code avec ESLint |
| `npm run format` | Formate le code avec Prettier |
| `npm run check` | Fait tout ce que fait la CI : format, lint, build, tests et couverture. À lancer avant chaque PR |
| `npm run measure:perf` | Mesure le poids de la musique, des images et du build (voir docs/PERFORMANCE.md) |
| `npm run bug-server` | Lance un petit serveur qui reçoit les rapports de bug (voir docs/SIGNALEMENT_DE_BUGS.md) |

## Changer de langue

Cliquer sur le bouton **🌐** en haut à droite de l'écran principal, puis choisir la langue. Le choix est gardé au prochain lancement.
Au premier lancement, le jeu prend la langue du navigateur s'il la connaît, sinon l'anglais.
Langues disponibles : anglais, français. Pour en ajouter une : [docs/AJOUTER_UNE_LANGUE.md](docs/AJOUTER_UNE_LANGUE.md).

## Signaler un bug

Cliquer sur le bouton **🐞** en bas à droite, décrire le problème et ajouter des captures si besoin. Le rapport contient aussi la sauvegarde et le journal d'erreurs du jeu.
Pour choisir qui reçoit les rapports (Discord, un serveur ou un email) : Réglages > Rapports de bug. Tout est expliqué dans [docs/SIGNALEMENT_DE_BUGS.md](docs/SIGNALEMENT_DE_BUGS.md).

## Dépannage

| Symptôme | Cause | Solution |
|---|---|---|
| `does not provide an export named 'styleText'` au build | Node 18 ou moins | `nvm install 22 && nvm use 22`, puis `npm ci` |
| `Map.groupBy is not a function` à la fin des tests | Node 20 : Vitest 5 plante en affichant les erreurs, et on ne voit pas quel test échoue | Passer à Node 22, puis `npm ci` |
| `npm ci` très long ou qui échoue en téléchargeant Electron | Electron télécharge un gros binaire | Pour le web et les tests seulement : `ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci` |
| `npm run electron:dev` n'ouvre pas de fenêtre sous WSL | Pas d'affichage graphique | Utiliser WSLg (Windows 11) ou lancer depuis Windows |
| Le jeu de lecture affiche « Voice service unreachable » | La reconnaissance vocale passe par Google et ne marche pas dans Electron ni dans Chromium sous Linux (DEBT-13) | Jouer dans Chrome ou Edge avec `npm run dev`. Détails : [MICROPHONE_FEATURE.md](docs/MICROPHONE_FEATURE.md) |
| « Running scripts is disabled on this system » sous Windows | PowerShell bloque les scripts | Lancer avec `-ExecutionPolicy Bypass` comme dans le tableau du haut |

## Structure du projet

```
src/
├── App.jsx            # Composant principal : contient encore la majorité de l'état et de la logique (DEBT-01)
├── components/        # Affichage : drawers, modals, profil, cartes des mini-jeux, ui
├── constants/         # Données du jeu, succès, chemins des images
├── utils/             # Logique : XP, dégâts, monstres, sons, succès, micro
└── **/__tests__/      # Tests (Vitest)
electron/main.cjs      # Point d'entrée Electron
public/assets/         # Images, sons, thèmes
scripts/               # Installation (setup.sh, setup.ps1) et mesures (measure.sh)
docs/                  # Documentation
```

## Documentation

| Document | Contenu |
|---|---|
| [docs/DEBT.md](docs/DEBT.md) | Registre de dette : carte du code, problèmes connus, mesures, plan |
| [docs/adr/](docs/adr/README.md) | Décisions d'architecture et leurs raisons |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Comment on travaille : branches, commits, PR, CI |
| [docs/MICROPHONE_FEATURE.md](docs/MICROPHONE_FEATURE.md) | Fonctionnement et limites du micro |
| [docs/AJOUTER_UNE_LANGUE.md](docs/AJOUTER_UNE_LANGUE.md) | Ajouter une langue au jeu, sans écrire de code |
| [docs/SIGNALEMENT_DE_BUGS.md](docs/SIGNALEMENT_DE_BUGS.md) | Envoyer un rapport de bug, choisir qui le reçoit, vérifier la réception |
| [docs/PERFORMANCE.md](docs/PERFORMANCE.md) | Ce qui ralentissait le jeu, ce qui a été fait, mesures avant/après |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Vue d'ensemble du code en 5 minutes |
| [docs/RUNBOOK.md](docs/RUNBOOK.md) | Que faire quand ça casse pendant une journée de classe |
| [CHANGELOG.md](CHANGELOG.md) | Tout ce qui a changé depuis la version reçue |

## Problèmes connus

- Le micro du jeu de lecture ne marche pas dans la version `.exe` (DEBT-13).
- `App.jsx` concentre encore la plupart de l'état et de la logique du jeu (DEBT-01).

La liste complète est dans le [registre de dette](docs/DEBT.md).