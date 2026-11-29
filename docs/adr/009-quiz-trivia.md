# 009 — Quiz : API Open Trivia DB, en dehors des niveaux et des succès
Date : 27/11/2026 — Statut : Acceptée

## Contexte
La feature New game (#17) demande un mini-jeu de culture générale qui utilise l'API Open Trivia DB (https://opentdb.com/), et qui s'intègre à côté des autres jeux sans casser les systèmes qui dépendent des mini-jeux.

Ce qu'on a constaté :
- les 6 jeux sont décrits dans `SKILL_DATA`, et cette liste alimente la sauvegarde, les niveaux, les monstres et les succès. Plusieurs succès parcourent **toutes** les compétences (`Object.values(skills)` dans `achievements.js`) ;
- l'API n'existe qu'en anglais ;
- elle n'accepte qu'une demande toutes les 5 secondes par ordinateur (HTTP 429 sinon) ;
- sans filtre, elle pose des questions sur des jeux vidéo et des films pour adultes ;
- le jeu peut tourner sans Internet (version `.exe`, salle de classe).

## Décision
1. Le quiz est une **carte du carrousel** (`CARTES_DU_CARROUSEL = [...SKILL_DATA, quiz]` dans `App.jsx`), mais **pas une compétence** : il n'a ni niveau, ni monstre, ni succès. Les succès qui parcourent toutes les compétences ne sont donc pas faussés.
2. Le code est rangé en 3 couches, chacune testée seule :
   - `services/trivia.js` : appel à l'API. Le réseau, l'attente et le hasard sont injectés ;
   - `logic/quiz.js` : déroulement d'une partie, en fonctions pures ;
   - `components/games/TriviaCard.jsx` et `TriviaGame.jsx` : affichage.
3. Seules 4 catégories adaptées aux enfants sont demandées : culture générale (9), sciences et nature (17), géographie (22), animaux (27).
4. Si l'API demande d'attendre (HTTP 429 ou code 5), on attend 5,1 secondes et on réessaie une fois. Si ça échoue encore, ou s'il n'y a pas d'Internet, on joue avec 10 questions de secours (`services/questionsDeSecours.json`), et le joueur est prévenu.
5. Les textes de l'interface sont traduits (clés `trivia.*` en anglais et en français). Les questions de l'API restent en anglais (DEBT-33).

## Alternatives écartées
- **Ajouter le quiz à `SKILL_DATA`** : il serait relié à tous les systèmes (sauvegarde, niveaux, succès), ce qui fausserait les succès « toutes les compétences ». Relier le quiz à ces systèmes, c'est la mission New game+, que nous n'avons pas choisie.
- **Ajouter le quiz dans `SkillCard`** : cette fonction a déjà une complexité de 107 (DEBT-18).
- **Traduire les questions automatiquement** : service extérieur, souvent payant, et qualité incertaine pour des enfants.
- **Pas de questions de secours** : le jeu serait vide sans Internet.

## Conséquences
- Le quiz se teste sans Internet : 100 % des lignes du nouveau code sont couvertes.
- En mode développement, React ouvre le quiz deux fois (mode strict) : le chargement prend environ 5 secondes. Ça n'arrive pas dans la version construite.
- Pour ajouter un autre jeu indépendant : une entrée dans `CARTES_DU_CARROUSEL`, un composant de carte et un composant de jeu, sur le même modèle.
- Dette acceptée : DEBT-33 (questions en anglais).
