# Changelog

Toutes les modifications notables du projet sont listées ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Chaque PR ajoute une ligne dans la section **Non publié**, avec son issue et l'item du registre de dette (`DEBT-XX`) si elle en corrige un.
Au moment d'un tag de version (`git tag vX.Y`), la section **Non publié** devient la section de cette version.

## [Non publié]

### Ajouté
- Performance : écran de chargement immédiat (HTML dans `index.html`, puis React) avec le pourcentage et le temps restant, et commande `npm run measure:perf` (ADR 008, `docs/PERFORMANCE.md`)
- Test `ressources.test.js` : chaque image et chaque son cité dans le code existe dans `public/`
- CI : rapport de couverture téléchargeable à chaque run, et vérification des vulnérabilités des dépendances du jeu (`npm audit`)
- Signalement de bugs : bouton 🐞, rapport complet (description, étapes, captures d'écran, sauvegarde, journal d'erreurs), envoyé à un webhook (format Discord), par email ou dans un fichier. Contact réglable dans les Réglages. Serveur de réception `npm run bug-server` et test de bout en bout (ADR 007, `docs/SIGNALEMENT_DE_BUGS.md`) (#28)
- Nouveau mini-jeu **Quiz** (culture générale) avec l'API Open Trivia DB : carte dans le carrousel, 10 questions, score et étoiles, textes en anglais et en français, questions de secours sans Internet (#17, ADR 009, `docs/GUIDE_UTILISATEUR.md`)
- Suite de tests (Vitest) lancée avec une seule commande : `npm test` ou `npm run test:coverage`
- Tests de caractérisation du combat (#6) et de la sauvegarde et des profils (#7), qui figent le comportement reçu
- CI GitHub Actions sur chaque push et chaque PR : lint, format, build, tests et couverture (sur le mirror privé, voir ADR 002)
- Seuils de couverture qui bloquent la CI s'ils ne sont pas atteints, et qu'on remonte à chaque série de tests (ADR 004)
- Prettier pour formater le code (`npm run format`, `npm run format:check`) (#5)
- Règle ESLint `complexity` pour suivre les fonctions trop complexes
- Registre de dette technique `docs/DEBT.md` : carte du code, items DEBT-01 à DEBT-24, mesures de départ, matrice de risque et plan
- Script `scripts/measure.sh` qui refait toutes les mesures (complexité, duplication, vulnérabilités, taille des fichiers, graphe)
- Décisions d'architecture (ADR 001 à 005) dans `docs/adr/`
- `CONTRIBUTING.md` : organisation, format des commits, relecture et CI
- Ce `CHANGELOG.md` (#29)
- Module `src/utils/speechRecognition.js`, testé à 100 % (#16)
- Module `src/utils/hasard.js` (choisirAuHasard, entierEntre), testé à 100 % (DEBT-08, #12)
- Mesure de la taille du build du projet reçu (`docs/metrics/before-build.txt`), base pour la feature Performance (#12)
- Scripts d'installation `scripts/setup.sh` (Linux, macOS, WSL) et `scripts/setup.ps1` (Windows), et commande `npm run check` qui fait les mêmes vérifications que la CI (#26)
- Tests de caractérisation de la montée de niveau et de la mort, et 17 tests de la logique du combat (#13)
- `docs/ARCHITECTURE.md` (vue d'ensemble et schémas) et `docs/RUNBOOK.md` (que faire quand ça casse) (#21)
- Traduction : bouton 🌐 dans le menu principal, jeu disponible en anglais et en français, langue sauvegardée. Une langue s'ajoute avec un seul fichier JSON (`docs/AJOUTER_UNE_LANGUE.md`, ADR 006) (DEBT-11, #27)

### Modifié
- Passation : guide utilisateur complet (quiz, langue, signaler un bug, écran de chargement), architecture et runbook à jour avec le quiz et la traduction, mesures de fin de projet dans `DEBT.md` (#47)
- Seuils de couverture remontés à 69 / 63 / 68 / 69 (couverture mesurée : 70,95 % des lignes)
- Musique en MP3 au lieu du WAV : 190 Mo -> 9,5 Mo. Images animées réduites et passées en WebP quand c'est plus léger : 35,5 Mo -> 13,2 Mo. Fond d'écran en WebP. `public/assets` passe de 241 Mo à 38 Mo
- Carrousel plus fluide : plus de flou sur les cartes de côté, transitions de 300 ms au lieu de 500 ms
- Images chargées à la demande et décodées sans bloquer l'affichage, police chargée dans `index.html`, animations réduites si le système le demande
- La sauvegarde passe par un seul module `src/services/storage.js`, testé à 100 % (DEBT-05, #11)
- Le hasard et la date de connexion sont injectés dans la logique du jeu, qui devient testable (DEBT-08, #12)
- La préparation commune des tests d'App est regroupée dans `preparerLeJeu.js` (#12)
- README réécrit : démarrage rapide, commandes, dépannage (#26)
- Node 22 partout (`.nvmrc`, CI, `engines` dans `package.json`) (DEBT-23, #26)
- La logique d'un coup réussi (dégâts, XP, niveaux, badges, nouveaux monstres) est sortie de `handleSuccessHit` dans des fonctions pures `src/logic/combat.js`, et les sons et animations sont joués à partir d'événements (DEBT-02, DEBT-06, DEBT-08, #13)
- Seuils de couverture remontés à 63 / 59 / 57 / 63, et 13 warnings de complexité au maximum au lieu de 14 (DEBT-25, #13)
- Le `.exe` Windows n'est plus construit à chaque push, seulement sur un tag `v*` ou à la main (DEBT-17, ADR 005)
- `docs/MICROPHONE_FEATURE.md` corrigé : le micro ne marche pas dans la version .exe (DEBT-13, #16)

### Corrigé
- Les bruitages (coups, monstres, montée de niveau, jeu de mémoire) sont enfin joués : les fichiers étaient rangés dans `ui/ui/` et `mob/mob/`, et deux sons n'existaient pas. Un son impossible à jouer est maintenant signalé dans la console (DEBT-26, #48)
- Le premier lancement n'affiche plus de fausses erreurs de sauvegarde dans la console (DEBT-07, #11)
- Changer de profil ne mélange plus les stats et la bordure entre les profils (DEBT-03, #8)
- Une sauvegarde corrompue ne donne plus un écran blanc : le jeu repart avec les valeurs par défaut (DEBT-04, #9)
- Les erreurs du micro (réseau, permission refusée, pas de micro, navigateur non compatible) sont affichées au joueur au lieu d'être silencieuses (DEBT-13, DEBT-07, #16)
- Un message d'erreur du micro n'est plus compté comme une mauvaise réponse (#16)
- Le micro ne redémarre plus en boucle après une erreur grave (#16)

### Supprimé
- `src/constants/assets.js`, du code mort jamais importé qui pointait vers 10 fichiers inexistants
- Les musiques en WAV et les GIF remplacés par leur version WebP
- `MenuDrawer_old.jsx`, du code mort jamais importé (DEBT-19, #10)
- Les `console.log` de debug du micro (DEBT-12, #16)

## [0.0.0] - Version reçue

Projet tel qu'on l'a reçu (commit `chore: import legacy project as received`) : jeu React + Vite + Electron, sans tests, sans CI de qualité. L'état de départ est décrit dans `docs/DEBT.md`.
