# Performance

Le sujet : *« The main menu of the game feels quite sluggish. The startup should be instant, with a loading screen that indicates a percentage of how much time is left before the game starts. After that, work on the game to make it snappy. Keep the animations, but make them feel better. You'll need to measure the improvement with the appropriate metrics. »*

Les choix sont expliqués dans l'[ADR 008](adr/008-performance.md).

## Ce qui ralentissait le jeu

| Problème trouvé | Effet pour le joueur |
|---|---|
| Page blanche tant que le JavaScript n'est pas lu, puis un jeu qui se remplit image par image | « Est-ce que j'ai bien cliqué ? » |
| La musique était en WAV non compressé : **190 Mo** pour 6 morceaux, jusqu'à 47 Mo pour un seul | La musique met longtemps à démarrer au premier combat, et le `.exe` est énorme |
| Des GIF animés très lourds : `book.gif` à 11,6 Mo (1 650 images), des axolotls de 1 065 × 678 px affichés en 80 px | Le jeu d'écriture et le jeu de rythme mettent du temps à s'afficher |
| Le fond d'écran en PNG de 385 Ko, alors qu'il est flou | Le premier affichage attend le fond |
| Un flou CSS (`blur`) appliqué à 4 cartes animées en permanence | Le carrousel saccade quand on change de carte |
| La police chargée depuis le JavaScript (`@import`) | Le texte change de police après l'affichage |
| Toutes les images chargées tout de suite, même dans les tiroirs fermés (180 icônes dans les Réglages) | Le démarrage télécharge des images invisibles |

## Ce qui a été fait

1. **Écran de chargement immédiat** : il est écrit dans `index.html`, donc il s'affiche avant même le JavaScript. Ensuite `DemarrageDuJeu` précharge les images visibles au démarrage (fond, logo, icônes des matières) et affiche **le pourcentage et le temps restant** (« 42 % · encore environ 3 s »). Le jeu apparaît d'un coup, complet. Il démarre quand même après 10 s, ou si une image manque.
2. **Musique en MP3** (VBR qualité 5) au lieu du WAV.
3. **Images animées allégées** : réduites à la taille où elles sont affichées, et passées en WebP animé quand c'est plus léger (sinon on garde un GIF redimensionné). On ne garde au plus que 400 images par animation.
4. **Fond d'écran en WebP.**
5. **Carrousel plus fluide** : plus de flou sur les cartes de côté (on garde l'assombrissement), une transition de 300 ms au lieu de 500 ms, limitée à `transform`, `opacity` et `filter`, et `will-change` pour que le navigateur prépare l'animation.
6. **Images chargées à la demande** (`loading="lazy"`) et décodées sans bloquer l'affichage (`decoding="async"`).
7. **Police chargée dans `index.html`**, avec une connexion préparée à l'avance (`preconnect`).
8. **Animations réduites** pour les personnes qui le demandent dans leur système (`prefers-reduced-motion`).
9. **Code mort retiré** : `src/constants/assets.js` n'était importé nulle part et pointait vers 10 fichiers qui n'existent pas.

## Mesures

Mesuré avec `npm run measure:perf` (poids des fichiers). « Avant » : le projet au commit `f47c901`.

| Mesure | Avant | Après | Gain |
|---|---|---|---|
| Premier affichage | page blanche jusqu'à la fin du JavaScript | écran de chargement dès la page ouverte | immédiat |
| Images téléchargées avant de jouer | 1,72 Mo | 0,89 Mo | **−48 %** |
| Musique | 190,20 Mo | 9,53 Mo | **−95 %** |
| Le plus gros morceau à charger avant d'entendre la musique | 47,25 Mo (`piano3.wav`) | 2,52 Mo (`piano3.mp3`) | **−95 %** |
| Images animées | 35,50 Mo | 13,20 Mo | **−63 %** |
| Tout `public/assets` (donc la taille du `.exe`) | 240,90 Mo | 37,56 Mo | **−84 %** |
| Cartes du carrousel floutées à chaque image | 4 | 0 | |
| Durée d'un changement de carte | 500 ms | 300 ms | |

Le temps de démarrage réel dépend de la machine et de la connexion. Le jeu l'écrit dans la console (F12) : `[performance] Jeu prêt en … ms`, et pose une marque `jeu-pret` visible dans l'onglet **Performance** des outils de développement.

### Refaire les mesures

```bash
npm run build
npm run measure:perf
```

Le résultat est écrit dans `docs/metrics/perf.txt`.

Pour le temps réel :
1. `npm run build && npm run preview`, puis ouvrir l'adresse affichée.
2. F12 > onglet **Network**, cocher « Disable cache », choisir « Fast 4G ».
3. Recharger : la console affiche `Jeu prêt en … ms`. L'onglet **Lighthouse** donne aussi un score de performance.

## Tests

- `src/services/__tests__/preload.test.js` : liste des images du démarrage, estimation du temps restant, avancement image par image, images manquantes.
- `src/components/__tests__/DemarrageDuJeu.test.jsx` : l'écran affiche le pourcentage et le temps restant, puis le jeu ; le jeu démarre même si le chargement est trop long.
- `src/__tests__/ressources.test.js` : **chaque image et chaque son cité dans le code existe** dans `public/`. Ça protège la conversion des fichiers : un chemin oublié rend la CI rouge.

## Ce qui reste (voir DEBT-32)

- Les bruitages des monstres sont encore en WAV (9 Mo en tout, de petits fichiers).
- 3 animations ne se réduisent pas bien (`phantom`, `blaze`, `axolotl_brown`) : elles sont gardées telles quelles.
- `SkillCard` redessine toutes les cartes du carrousel à chaque changement : à revoir avec le découpage de `SkillCard` (DEBT-18).
- La police vient de Google Fonts : sans internet, le jeu utilise une police de secours.
