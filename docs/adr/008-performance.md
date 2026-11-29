# 008 — Performance : écran de chargement immédiat et fichiers allégés

Date : 29/11/2026 — Statut : Acceptée

## Contexte

Le menu principal paraissait lent : page blanche au démarrage, images qui arrivaient une par une, carrousel qui saccadait. Les mesures (voir [PERFORMANCE.md](../PERFORMANCE.md)) ont montré que le poids venait surtout des fichiers : 190 Mo de musique en WAV et 35 Mo de GIF animés, dont un de 11,6 Mo.

## Décision

- **Écran de chargement en deux temps** : une version en HTML et CSS dans `index.html`, affichée avant le JavaScript, puis la version React (`LoadingScreen`), avec les mêmes classes, qui montre le pourcentage et le temps restant. Le temps restant est estimé à partir de la vitesse observée : temps écoulé × (reste / déjà fait).
- **On ne précharge que ce qui est visible au démarrage** (`ressourcesDuDemarrage`) : fond, logo, dos des cartes et icônes des matières. Le reste se charge à la demande (`loading="lazy"`).
- **Le jeu démarre toujours** : une image en échec compte comme terminée, et après 10 s le jeu s'affiche quoi qu'il arrive.
- **Formats** : MP3 pour la musique (lu partout, y compris dans Electron), WebP pour le fond et les animations quand c'est plus léger. Sinon on garde un GIF redimensionné. Les fichiers ont été convertis une fois avec ffmpeg et Pillow, et le test `ressources.test.js` vérifie que chaque chemin du code existe.
- **Animations gardées, mais moins coûteuses** : pas de `blur` sur les cartes, des transitions plus courtes et limitées aux propriétés que le navigateur anime sans recalculer la page.

## Alternatives écartées

- **Découper le JavaScript** (`React.lazy` pour les tiroirs) : le JavaScript ne pèse que 0,35 Mo, contre 240 Mo de fichiers. Le gain aurait été faible pour un risque de régression.
- **Une barre de progression qui avance toute seule** : elle ne dirait pas la vérité sur le temps restant, ce que demande le sujet.
- **Opus ou OGG pour la musique** : un peu plus léger que le MP3, mais moins bien pris en charge selon les navigateurs.
- **Garder les WAV et les charger en streaming** : le `.exe` serait resté à plus de 240 Mo.

## Conséquences

- Un nouveau fichier image doit être ajouté déjà léger. Le test `ressources.test.js` ne vérifie que son existence, pas son poids.
- `npm run measure:perf` permet de suivre le poids à chaque PR.
- Le reste à faire est noté en DEBT-32.
