# CodeWash – Level Up RPG

Educational RPG game (React + Vite, packaged with Electron for Windows).
This repository is being cleaned up following the Code Wash Inc. protocol.

## Prerequisites

- [Node.js](https://nodejs.org/) **20** (see `.nvmrc`, same version as the CI)
  - with nvm: `nvm use`
- npm (comes with Node)

## Installation

```bash
npm ci
```

## Run the project

| Command | Description |
|---|---|
| `npm run dev` | Start the game in the browser (Vite dev server) |
| `npm run electron:dev` | Build and launch the desktop (Electron) version |
| `npm run electron:build` | Build the Windows portable exe in `release/LevelUpRPG-Portable.exe` |
| `npm run lint` | Run ESLint |

## Project structure

```
src/
├── App.jsx            # Main component (very large, ~1500 lines)
├── components/        # UI: drawers, modals, profile, skills, ui
├── constants/         # Game data, achievements, assets paths
└── utils/             # Game logic (XP, damage, mobs), sounds, achievements
electron/main.cjs      # Electron entry point
public/assets/         # Images, sounds, themes
docs/                  # Project documentation
```

## Known issues

- The **Bug Report** button on the main menu only shows a placeholder message.
- `src/components/drawers/MenuDrawer_old.jsx` is not imported anywhere (dead code).
- `App.jsx` concentrates most of the state and logic of the game.