# Installe le projet sur Windows (issue #26)
# Usage (depuis la racine du projet, dans PowerShell) :
#   powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
$ErrorActionPreference = 'Stop'
$NodeMin = 22

Write-Host '== CodeWash : installation =='

# 1. Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host 'ERREUR : Node.js n''est pas installé.'
    Write-Host "Installe-le avec : winget install OpenJS.NodeJS.LTS  (ou https://nodejs.org, version $NodeMin ou plus)"
    Write-Host 'Puis ferme et rouvre PowerShell, et relance ce script.'
    exit 1
}

$NodeMajor = [int](node -p "process.versions.node.split('.')[0]")
if ($NodeMajor -lt $NodeMin) {
    Write-Host "ERREUR : Node $(node -v) trouvé, il faut Node $NodeMin ou plus."
    Write-Host 'Mets à jour avec : winget upgrade OpenJS.NodeJS.LTS'
    exit 1
}
Write-Host "Node $(node -v) : OK"

# 2. Dépendances (versions exactes du package-lock.json)
npm ci
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ''
Write-Host 'Installation terminée. Pour la suite :'
Write-Host '  npm run dev            lancer le jeu dans le navigateur'
Write-Host '  npm run electron:dev   lancer la version bureau'
Write-Host '  npm test               lancer les tests'
Write-Host '  npm run check          tout vérifier avant une PR'
