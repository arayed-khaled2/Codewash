#!/usr/bin/env bash
# Installe le projet sur Linux, macOS et WSL (issue #26)
# Usage : ./scripts/setup.sh (depuis la racine du projet)
set -e

NODE_MIN=22

echo "== CodeWash : installation =="

# 1. Node.js : on essaie nvm (version écrite dans .nvmrc), sinon on vérifie la version installée
if [ -s "$HOME/.nvm/nvm.sh" ]; then
    # shellcheck disable=SC1091
    . "$HOME/.nvm/nvm.sh"
    nvm install >/dev/null
    nvm use >/dev/null
fi

if ! command -v node >/dev/null 2>&1; then
    echo "ERREUR : Node.js n'est pas installé."
    echo "Installe nvm (https://github.com/nvm-sh/nvm) puis relance ce script."
    exit 1
fi

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt "$NODE_MIN" ]; then
    echo "ERREUR : Node $(node -v) trouvé, il faut Node $NODE_MIN ou plus."
    echo "Avec nvm : nvm install $NODE_MIN && nvm use $NODE_MIN"
    exit 1
fi
echo "Node $(node -v) : OK"

# 2. Dépendances (versions exactes du package-lock.json)
npm ci

echo ""
echo "Installation terminée. Pour la suite :"
echo "  npm run dev     lancer le jeu dans le navigateur"
echo "  npm test        lancer les tests"
echo "  npm run check   tout vérifier avant une PR (format, lint, build, tests)"
