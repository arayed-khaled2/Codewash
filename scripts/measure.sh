#!/bin/bash
# Refait toutes les mesures du DEBT.md et les range dans docs/metrics/
# Usage : ./scripts/measure.sh (depuis la racine du projet)
mkdir -p docs/metrics
npx eslint src --rule '{"complexity":["warn",10]}' > docs/metrics/complexity.txt
npx -y jscpd@4 src --min-tokens 50 > docs/metrics/duplication.txt
npm audit > docs/metrics/npm-audit.txt
npx -y madge --image docs/graph.svg src/main.jsx
find src -name '*.js*' | xargs wc -l | sort -rn > docs/metrics/file-sizes.txt