# Registre de dette technique (CodeWash)

Ce fichier liste tout ce qu'on a trouvé de problématique dans le projet qu'on a reçu, et comment on compte s'en occuper. On le met à jour au fur et à mesure : quand une PR corrige un point, elle cite son numéro (DEBT-XX) et on change le statut ici.

Toutes les mesures "avant" ont été faites sur le premier commit (`chore: import legacy project as received`), donc sur le projet tel qu'on l'a reçu.

Répartition : Khaled s'est occupé de la carte du code, de la liste des problèmes, de la matrice de risque et du plan. Gaspard s'est occupé des mesures (coverage, complexité, duplication, taille des fichiers). On a fait `npm audit` ensemble.

---

## 1. Carte du code

### Les technos

Le jeu est fait en React 19 avec Vite, Tailwind pour le style, et Electron pour sortir une version Windows en .exe. Quand on l'a reçu, il n'y avait aucun test, et la seule CI présente servait juste à construire le .exe.

### Qui appelle qui

![Graphe des dépendances](graph.svg)

Graphe généré avec `npx madge --image docs/graph.svg src/main.jsx`.

Ce qu'on en retient : la couverture est passée de 0 à 64 %, et la duplication a été divisée par plus de 3. La complexité commence à baisser avec la #13 (14 → 13 fonctions au-dessus de 10). La suite est l'objet des issues #14 et #15.
- presque tout passe par `App.jsx`, il importe quasiment tous les autres fichiers
- `SkillCard.jsx` gère l'affichage de tous les mini-jeux
- `MenuDrawer_old.jsx` n'était importé nulle part, c'était du code mort (supprimé dans l'issue #10)
- pas de dépendance circulaire, au moins ça

### Où sont les données

Tout l'état du jeu est dans `App.jsx` (26 `useState`), il n'y a pas de store séparé.

Ce qui est sauvegardé dans le localStorage :

| Clé | Ce qu'il y a dedans |
|---|---|
| `currentProfile_v1` | le profil actif (1, 2 ou 3) |
| `heroProfileNames_v1` | le nom des profils |
| `heroParentStatus_v1` | si un parent a validé le profil |
| `heroSkills_v23_p{id}` | les niveaux, le thème et les stats d'un profil |
| `heroSkills_v23` | l'ancienne version de la sauvegarde, gardée pour le profil 1 |
| `borderEffect_p{id}` et `borderColor_p{id}` | la bordure choisie |

Ce qui n'est pas sauvegardé : la vie du joueur, le combat en cours, les menus ouverts, et le volume (il revient à la valeur par défaut à chaque lancement, ce qui est un peu pénible).

### Les entrées/sorties

| Quoi | Où on l'a trouvé |
|---|---|
| Sauvegarde | au départ, `localStorage` était lu et écrit directement à plusieurs endroits de `App.jsx`. Depuis l'issue #11, tout passe par `src/services/storage.js` |
| Son | appels directs à `soundManager` (`playClick()`, `playLevelUp()`, etc.) |
| Micro | `webkitSpeechRecognition`, qui envoie la voix aux serveurs de Google |
| Date | `new Date()` pour compter les jours de connexion |
| Hasard | `getRandomMob` et `Math.random` pour choisir les monstres |
| Réseau | des images de secours chargées depuis `placehold.co` et `transparenttextures.com` |

Le problème c'est que tout ça est appelé directement dans la logique du jeu. Du coup pour les tests, on ne peut pas facilement remplacer le son, la date ou le hasard par une fausse version.

---

## 2. Mesures de départ

Toutes les mesures se refont avec un seul script, lancé depuis la racine du projet :

    ./scripts/measure.sh

Les résultats arrivent dans `docs/metrics/` et le graphe est mis à jour dans `docs/graph.svg`.

Les mesures de départ ont été prises sur le commit `4ff8704` (le projet tel qu'on l'a reçu). Les fichiers correspondants commencent par `before-` dans `docs/metrics/`.

| Mesure | Outil | Résultat au départ |
|---|---|---|
| Couverture de tests | aucun test | 0 % |
| Complexité cyclomatique | ESLint, règle `complexity` (limite 10) | 14 fonctions au-dessus de 10. La pire est dans `SkillCard.jsx` avec 107, ensuite `App.jsx` avec 31 |
| Duplication | jscpd 4 (`--min-tokens 50`) | 9 blocs copiés, 324 lignes sur 37 fichiers, soit 5,95 % |
| Taille des fichiers | `wc -l` | 6 938 lignes en tout. `App.jsx` 1 492, `GlobalStyles.jsx` 1 302, `SkillCard.jsx` 778 |
| Vulnérabilités | `npm audit` | 36 (1 critique, 27 hautes, 7 moyennes, 1 faible) |

Pour la complexité : c'est le nombre de chemins possibles dans une fonction, chaque `if`, `&&` ou `?` en rajoute un. On a pris 10 comme limite parce que c'est la valeur par défaut d'ESLint, au-delà ça devient vraiment dur à tester.

Remarque : en relançant `npm audit` le 27/11/2026 sur le même commit de départ, on trouve 31 vulnérabilités au lieu de 36. La base de données d'npm évolue, donc un chiffre d'audit n'a de sens qu'avec sa date.

On a fixé la version de jscpd dans le script (`jscpd@4`). En testant, on s'est rendu compte qu'avec la dernière version on trouvait 6 copies au lieu de 9 sur le même code. Si l'outil change, les chiffres changent et on ne peut plus comparer avant/après, donc on garde toujours la même version.

---

## 3. Les problèmes trouvés

Pour l'effort on a fait simple : petit = quelques heures, moyen = à peu près une journée, gros = plusieurs jours.

| ID | Où | Problème | Impact | Risque | Effort | Priorité | Statut |
|---|---|---|---|---|---|---|---|
| DEBT-01 | `App.jsx` | Le fichier fait 1 492 lignes et s'occupe de tout : données, règles du jeu, son, micro, affichage | Très dur à lire et à tester | Élevé | Gros | Haute | Ouvert |
| DEBT-02 | `App.jsx`, `handleSuccessHit` (l.444) | Une seule fonction de 360 lignes qui gère les dégâts, l'XP, les niveaux, les badges et les sons | Le cœur du jeu n'est pas testable en l'état | Élevé | Gros | Haute | Corrigé (issue #13) : la logique du coup réussi est dans `src/logic/combat.js`, en fonctions pures testées à 100 %. La complexité de `handleSuccessHit` passe de 17 (plus un bloc interne à 24) à 13 |
| DEBT-03 | `App.jsx`, `handleSwitchProfile` (l.925) | Bug : quand on change de profil, les stats et la bordure de l'ancien profil sont gardées et sauvegardées dans le nouveau | Les sauvegardes se mélangent entre profils | Élevé | Petit | Haute | Corrigé (issue #8) |
| DEBT-04 | `App.jsx`, l.50 à 52 | Bug : si la sauvegarde est corrompue, `JSON.parse` plante et on a un écran blanc | Le jeu ne se lance plus du tout | Élevé | Petit | Haute | Corrigé (issue #9) |
| DEBT-05 | `App.jsx` (`loadSkills`, `loadTheme`, `loadStats`, `getProfileStats`) | Le même code de lecture de sauvegarde est copié 4 fois | Si on change le format il faut penser à modifier 4 endroits | Moyen | Petit | Moyenne | Corrigé (issue #11) |
| DEBT-06 | `App.jsx`, l.491, 652, 834, 854 et 1481 | Le bloc "ajouter 1 à une stat puis vérifier les succès" est copié 5 fois | Facile d'en oublier un | Moyen | Petit | Moyenne | Corrigé en partie (issue #13) : les 3 blocs de stats d'une victoire sont remplacés par `statsApresVictoire`. Restent les compteurs de mort, de thème et de bordure dans `App.jsx` |
| DEBT-07 | `App.jsx`, fonctions `load…` et micro (l.1043) | Au premier lancement, l'absence de sauvegarde est traitée comme une erreur (on voit "Failed to parse theme/stats" dans la console). Et quand le micro plante, le joueur n'est pas prévenu | Console polluée, et le joueur ne comprend pas ce qui se passe | Moyen | Petit | Moyenne | Corrigé : la console est propre au premier lancement (issue #11), et les erreurs du micro sont affichées au joueur (issue #16) |
| DEBT-08 | `App.jsx` | Le son, la date et le hasard sont appelés directement dans la logique | Impossible d'avoir des tests fiables | Moyen | Moyen | Haute | Corrigé en partie (issue #12) : le hasard de gameUtils et la date de connexion sont injectés. Le son est sorti de la logique du combat avec la #13 : `combat.js` renvoie des événements, et `App.jsx` joue les sons. Le hasard purement visuel (PhantomEvent, mélange des cartes, couleurs de l'axolotl, aura, position des dégâts) reste en dette résiduelle : il ne change pas les règles du jeu |
| DEBT-09 | `App.jsx` | Des nombres sans nom un peu partout : un boss tous les 20 niveaux, 7 difficultés, 10 cœurs | On doit deviner les règles du jeu en lisant le code | Faible | Petit | Basse | Ouvert |
| DEBT-10 | `App.jsx` et textes des quêtes | Le thème "minecraft" et des noms Minecraft sont écrits en dur (Netherite, "redstone circuits" dans la quête de maths) | Bloque la feature Thèmes | Moyen | Petit | Moyenne | Ouvert |
| DEBT-11 | Tout l'affichage | Les textes sont en anglais directement dans le code ("Level Up!", "YOU DIED"…) et le micro est réglé en en-US | Bloque la feature Traduction | Moyen | Moyen | Moyenne | Corrigé (#27) : interface traduite (anglais, français), reste DEBT-25 |
| DEBT-12 | `App.jsx`, l.999 à 1101 | Une vingtaine de `console.log` de debug oubliés | Console illisible | Faible | Petit | Basse | Corrigé (#16) |
| DEBT-13 | Jeu de lecture | Bug : le micro ne marche pas, on a une erreur `network` dans la console. La reconnaissance vocale passe par les serveurs de Google, et ça ne marche ni dans Electron ni dans Chromium sous Linux. Pourtant `docs/MICROPHONE_FEATURE.md` dit que ça marche dans le .exe | Le jeu de lecture est injouable | Élevé | Moyen | Haute | En partie (#16) : le joueur est prévenu, mais le micro ne marche toujours pas dans Electron |
| DEBT-14 | Jeu de calcul (`SkillCard.jsx` l.581) | Le nombre de cases affichées donne le nombre de chiffres de la réponse, ce qui aide l'enfant. Et tout l'affichage du jeu tient sur une seule ligne de code | Indice involontaire, et code très dur à modifier | Moyen | Moyen | Moyenne | Ouvert |
| DEBT-15 | `SkillCard.jsx` l.605 | Il y a un bouton "Skip / Manual Success" visible qui permet de gagner sans répondre | N'importe qui peut tricher | Moyen | Petit | Moyenne | Ouvert |
| DEBT-16 | `package.json` | 36 vulnérabilités d'après `npm audit`. La critique vient de `tar@7.5.13`, qui est une dépendance d'`electron-builder` (on l'a vérifié avec `npm ls tar`, voir `metrics/npm-ls-tar.txt`). Il ne sert qu'à construire le .exe | Le risque concerne la machine qui build, pas les joueurs | Moyen | Petit | Moyenne | Ouvert |
| DEBT-17 | `.github/workflows/build-exe.yml` | La CI qu'on a reçue échoue dès le premier push, et en plus elle crée une nouvelle release GitHub à chaque push sur main | CI rouge et des releases inutiles | Moyen | Petit | Moyenne | Corrigé : le .exe n'est construit que sur un tag `v*` ou à la main (ADR 005) |
| DEBT-18 | `SkillCard.jsx` (l.65) | Une seule fonction affiche tous les mini-jeux, avec une complexité de 107 (de loin la pire du projet) | Toucher un mini-jeu risque d'en casser un autre | Élevé | Gros | Haute | Ouvert |
| DEBT-19 | `MenuDrawer_old.jsx` | Ancienne version de `MenuDrawer.jsx` qui n'est plus utilisée. Elle représente 4 des 9 copies trouvées par jscpd | Code mort qui fausse les mesures de duplication | Faible | Petit | Basse | Corrigé (issue #10) : duplication passée de 5,92 % à 1,69 % |
| DEBT-20 | `CosmeticsDrawer.jsx`, `ResetModal.jsx` et `ParentalVerificationModal.jsx` | Des morceaux d'affichage copiés-collés | Il faut faire la même modif à plusieurs endroits | Faible | Petit | Basse | Ouvert |
| DEBT-21 | `App.jsx`, `loadSkills` | Si une sauvegarde contient des stats mais pas de compétences, un nombre s'affiche en `NaN` (React le signale dans le test DEBT-03). Trouvé pendant l'issue #11 | Affichage cassé pour une sauvegarde incomplète | Faible | Petit | Basse | Ouvert (à traiter avec la refacto de `loadSkills`) |
| DEBT-22 | `.github/workflows/` | GitHub Actions n'est pas disponible sur l'organisation Epitech : la CI tourne sur un mirror privé de Khaled (ADR 002) | Si le mirror n'est plus synchronisé, les PR ne sont plus vérifiées | Moyen | Petit | Moyenne | Accepté (ADR 002) |
| DEBT-23 | `.nvmrc`, `.github/workflows/ci.yml` | Le projet dit Node 20, mais vitest 5 demande Node 22. Avec Node 20, quand un test échoue, l'erreur est cachée par un crash (`Map.groupBy is not a function`) | On ne voit plus pourquoi un test échoue | Moyen | Petit | Haute | Corrigé (issue #26) : Node 22 partout (`.nvmrc`, CI, `engines` dans `package.json`) |
| DEBT-24 | `achievementUtils.js`, `dateDuJour` | La date du jour est calculée en heure UTC (`toISOString`). En France, entre minuit et 1 h (2 h en été), une connexion est comptée pour la veille. Trouvé pendant l'issue #12 | Les jours de connexion peuvent être faux pour un joueur qui joue tard | Faible | Petit | Basse | Ouvert (facile à tester maintenant que la date est injectée) |
| DEBT-25 | `vite.config.js` | Le seuil de couverture des lignes a été baissé de 57 à 55 % pendant l'issue #5 : Prettier découpe les longues lignes, ce qui change le calcul | Un seuil baissé laisse passer du code moins testé | Faible | Petit | Basse | Corrigé (issue #13) : les seuils sont remontés à 63 / 59 / 57 / 63, avec une petite marge car la couverture d'App varie de quelques centièmes à cause des minuteries (ADR 004) |
| DEBT-26 | `soundManager.js` | Bug : les effets sonores des combats (coup, mort du monstre, montée de niveau) ne s'entendent jamais, et la musique du menu reste faible même au volume maximum. Constaté pendant l'issue #13 sur le code d'origine, donc antérieur à la refacto | Le jeu perd tout son retour sonore | Moyen | Moyen | Moyenne | Corrigé (issue #48) : les fichiers sont rangés au bon endroit, et un test vérifie que chaque son du code existe |
| DEBT-27 | `App.jsx`, `jouerLesEvenements` | Les sons et animations d'un coup réussi sont encore lancés depuis l'intérieur de `setSkills`, comme dans le code d'origine. En mode strict, React peut appeler cette fonction deux fois | Risque de son ou d'animation joué deux fois | Faible | Petit | Basse | Ouvert (dette résiduelle : comportement d'origine gardé pour ne pas changer le jeu pendant la refacto) |
| DEBT-28 | `constants/gameData.jsx`, `gameUtils.js` | Après la traduction (#27), restent en anglais : les noms des monstres et des thèmes, et les mots à lire et à écrire des mini-jeux (le micro écoute en anglais). Voir ADR 006 | Un enfant qui ne lit pas l'anglais ne peut pas jouer à la lecture ni à l'écriture | Moyen | Moyen | Moyenne | Ouvert |
| DEBT-29 | `services/bugReport.js`, réglage du contact | L'adresse du webhook des rapports de bug est stockée dans le navigateur : on peut la lire avec les outils de développement et envoyer de faux rapports. Aucune limite d'envoi non plus. Trouvé pendant l'issue #28 (ADR 007) | Spam possible dans le salon ou le serveur qui reçoit les rapports | Faible | Moyen | Basse | Ouvert |
| DEBT-30 | `GlobalStyles.jsx` (`body { overflow: hidden }`), boutons du bas dans `App.jsx` | Sur une petite fenêtre, le bouton de signalement de bugs et les cœurs sont sous le bord de l'écran, et on ne peut pas faire défiler la page pour les voir. Comportement du projet reçu, trouvé en testant l'issue #28 | Le joueur ne trouve pas le bouton bug sans dézoomer (Ctrl et -) | Moyen | Petit | Moyenne | Ouvert |
| DEBT-31 | `constants/gameData.jsx`, thèmes kpop, pokemon et spy | 4 images citées par les thèmes n'ont jamais existé (`kpop_memorycard.jpg`, `pokemon_memorycard.jpg`, `spy_logo.png`, `spy_memorycard.jpg`). Trouvé par le test `ressources.test.js` (feature Performance), qui les liste comme exceptions connues | Images de secours (📦) dans ces thèmes | Faible | Petit | Basse | Ouvert (à régler avec la feature Thèmes) |
| DEBT-32 | `public/assets`, `SkillCard.jsx` | Reste de la feature Performance : bruitages des monstres encore en WAV (9 Mo), 3 animations qui ne se réduisent pas bien (`phantom`, `blaze`, `axolotl_brown`), toutes les cartes du carrousel redessinées à chaque changement, police chargée depuis Google Fonts (voir docs/PERFORMANCE.md) | Démarrage et carrousel encore améliorables | Faible | Moyen | Basse | Ouvert |
| DEBT-33 | `services/trivia.js` | Les questions du quiz viennent de l'API Open Trivia DB, qui n'existe qu'en anglais : elles restent en anglais quand le jeu est en français (#17, ADR 009) | Un enfant qui ne lit pas l'anglais ne peut pas jouer au quiz | Moyen | Gros | Basse | Accepté (contrainte de l'API imposée par le sujet) |

---

## 4. Matrice de risque

On a classé chaque problème selon son impact (à quel point c'est grave) et sa probabilité (est-ce que ça arrive ou gêne souvent).

| | Probabilité faible | Probabilité moyenne | Probabilité forte |
|---|---|---|---|
| Impact fort | DEBT-04 | DEBT-03, DEBT-16 | DEBT-01, DEBT-02, DEBT-13, DEBT-18 |
| Impact moyen | DEBT-15, DEBT-22 | DEBT-05, DEBT-06, DEBT-07, DEBT-14, DEBT-17, DEBT-23 | DEBT-08, DEBT-10, DEBT-11, DEBT-26, DEBT-28, DEBT-30, DEBT-33 |
| Impact faible | DEBT-19, DEBT-24, DEBT-25, DEBT-27, DEBT-29, DEBT-31 | DEBT-12, DEBT-20, DEBT-21, DEBT-32 | DEBT-09 |

L'idée c'est de commencer par la case en haut à droite.

---

## 5. Plan d'attaque

1. **Mettre en place la CI et les tests.** Fait (issues #4, #6, #7). La CI bloque le merge si le lint, le format, le build, les tests ou la couverture échouent. Les tests figent le comportement actuel : un coup réussi, une mauvaise réponse, le chargement d'une sauvegarde et le changement de profil. Reste à figer la montée de niveau, avant de découper `handleSuccessHit`.

2. **Corriger ce qui est rapide.** Fait. DEBT-03 (#8), DEBT-04 (#9), DEBT-19 (#10) et DEBT-17.

3. **Regrouper la sauvegarde dans un seul fichier** (DEBT-05 et DEBT-07).Fait (#11). La sauvegarde passe par `src/services/storage.js`, testé à 100 %.

4. **Sortir le son, la date et le hasard de la logique du jeu**, puis découper `handleSuccessHit` et `SkillCard` (DEBT-08, 02, 06 et 18). C'est le gros morceau, mais il faut que ce soit fait avant d'ajouter le quiz (New game), sinon on va empiler du code sur quelque chose de fragile. En cours : issues #12 à #15.

5. **Sortir les textes et le thème du code** (DEBT-10 et DEBT-11), pour pouvoir faire les features Traduction et Thèmes proprement.

6. **Mettre à jour les dépendances** (DEBT-16) en dernier. `npm audit fix` peut casser le build, mais à ce moment-là la CI nous préviendra.

---

## 6. Suivi des mesures

À chaque PR qui touche au code, on relance `./scripts/measure.sh` et `npm run test:coverage`, puis on ajoute une ligne au tableau.

| Quand | Couverture (lignes / branches) | Fonctions trop complexes (> 10) | Duplication | Lignes de `App.jsx` |
|---|---|---|---|---|
| Projet reçu (`4ff8704`) | 0 % / 0 % | 14 (pire : 107) | 5,95 % (9 copies) | 1 492 |
| Après l'issue #11 | 55,62 % / 51,42 % | 14 | 2,02 % (6 copies) | 1 652 |
| Après les issues #12 et #16 | 57,69 % / 54,06 % | 14 | 1,65 % (5 copies) | 1 635 |
| Après l'issue #13 | 63,94 % / 59,58 % | 13 | 1,55 % (5 copies) | 1 406 |
| Après l'issue #27 (traduction) | 59,30 % / 55,04 % | 13 | non remesurée | 1 460 |
| Après l'issue #28 (signalement de bugs) | 68,51 % / 62,69 % | 13 | non remesurée | 1 464 |
| Après la Performance (#18) et le quiz (#17) : fin du projet | 70,95 % / 64,77 % | 13 (pire : 107) | 0,94 % (6 copies) | 1 478 |

PR qui ont fait bouger ces chiffres :
- #10 : suppression du code mort (DEBT-19), la duplication passe de 5,95 % à 1,69 %
- #5 : Prettier, `App.jsx` gagne des lignes car les longues lignes sont coupées (le seuil de couverture des lignes passe de 57 à 55, voir ADR 004)
- #11 : module de sauvegarde (DEBT-05, DEBT-07), un clone en plus dans les tests, regroupé dans la #12
- #16 (Gaspard) : module du micro testé à 100 % (DEBT-13, DEBT-07, DEBT-12), la complexité de `SkillCard` passe de 107 à 110
- #12 : hasard et date injectés (DEBT-08 en partie), préparation des tests regroupée, le clone des tests disparaît
- #13 : logique des coups sortie dans `src/logic/combat.js`, 2 tests de caractérisation (montée de niveau, mort), un warning de complexité en moins, couverture +6 points
- #27 (Gaspard) : traduction, 254 textes sortis du code dans `src/i18n/locales/`, `src/i18n` couvert à 100 %. La couverture globale baisse un peu car `App.jsx` gagne des lignes
- #28 (Gaspard) : signalement de bugs, 75 tests de plus dont un test de bout en bout avec un vrai serveur, couverture +9 points
- Performance (Gaspard) : `public/assets` passe de 241 Mo à 38 Mo, la musique de 190 Mo à 9,5 Mo (mesures dans `docs/PERFORMANCE.md`)

Ce qu'on en retient : la couverture est passée de 0 à 55 % et la duplication a été divisée par 3. La complexité n'a pas encore bougé : c'est l'objet des issues #12 à #15.

---

## 7. Ce qu'on laisse à la prochaine équipe

Ce qui reste ouvert, par ordre de priorité, et pourquoi on ne l'a pas fait.

| Priorité | Items | Pourquoi ce n'est pas fait | Par où commencer |
|---|---|---|---|
| 1 | DEBT-18, DEBT-14, DEBT-15 : `SkillCard.jsx` (complexité 107), l'indice du jeu de calcul, le bouton « Skip » | C'est le plus gros fichier du jeu et il affiche tous les mini-jeux. Le découper demande d'abord des tests de caractérisation de chaque mini-jeu, et on a donné la priorité aux features | Écrire un test par mini-jeu, puis sortir chaque mini-jeu dans son propre composant |
| 2 | DEBT-01 : `App.jsx` (environ 1 470 lignes, 33 `useState`) | La logique du combat (DEBT-02) et la sauvegarde (DEBT-05) en sont déjà sorties. Le reste (profils, cosmétiques, succès) demande un store, ce qui est un gros changement | Sortir les profils dans un hook `useProfils`, sur le modèle de `services/storage.js` |
| 3 | DEBT-13 : le micro ne marche pas dans le `.exe` | La reconnaissance vocale de Chrome passe par Google, qui n'est pas disponible dans Electron. Il faudrait une reconnaissance hors ligne (Vosk, Whisper), ce qui est une feature à part entière | Le joueur est déjà prévenu. Voir `docs/MICROPHONE_FEATURE.md` |
| 4 | DEBT-16 : vulnérabilités `npm audit` | Elles viennent des outils de build (`electron-builder`), pas du jeu. La CI vérifie que les dépendances du jeu n'en ont pas de grave. Mettre à jour Electron peut casser le `.exe` | Mettre à jour `electron-builder` sur une branche, puis tester `npm run electron:build` |
| 5 | DEBT-30 : boutons du bas hors de l'écran sur petite fenêtre | Trouvé à la fin. La correction touche la mise en page de tout l'écran principal | Retirer `overflow: hidden` du `body`, ou placer les boutons en `position: fixed` |
| 6 | DEBT-10, DEBT-28, DEBT-31 : noms Minecraft, monstres et mots non traduits, images des thèmes | Liés à la feature Thèmes, qu'on n'a pas choisie | Suivre `docs/AJOUTER_UNE_LANGUE.md` pour le texte, puis ADR 006 |
| 7 | DEBT-09, DEBT-20, DEBT-21, DEBT-24, DEBT-27, DEBT-29, DEBT-32 | Petits items, sans risque pour les enfants | Chaque ligne du tableau de la section 3 dit où regarder |

Les dettes **acceptées** (on a choisi de vivre avec) : DEBT-22, la CI sur un mirror privé, car GitHub Actions n'est pas disponible sur l'organisation Epitech (ADR 002).

Hors dette numérotée : `ProfileCard` et `MobWithAura` ont une complexité de 11 (limite : 10). C'est un petit refacto, laissé dans l'issue #39.
