# Runbook : que faire quand ça casse

Ce document est pour la personne de garde pendant une journée de classe. Chaque cas donne : comment reconnaître le problème, quoi faire tout de suite, et quoi faire ensuite.

Règle générale : **d'abord remettre l'enfant en jeu, ensuite comprendre**. Toujours noter ce qui s'est passé (heure, profil, mini-jeu, message affiché) pour ouvrir une issue après.

## Accès rapide

| Besoin | Où |
|---|---|
| Installer ou relancer le projet | [README](../README.md), section « Démarrage rapide » |
| Problèmes connus | [DEBT.md](DEBT.md) |
| Fonctionnement du micro | [MICROPHONE_FEATURE.md](MICROPHONE_FEATURE.md) |
| État de la CI | https://github.com/arayed-khaled2/Codewash/actions (mirror privé : demander l'accès à l'équipe, voir ADR 002 et DEBT-22) |
| Dernières versions du `.exe` | onglet Releases du dépôt |

## 1. Écran blanc ou noir au lancement

**Reconnaître** : la fenêtre s'ouvre mais rien ne s'affiche.

**Tout de suite**
1. Fermer et relancer le jeu.
2. Si ça recommence dans la version navigateur : ouvrir la console (F12) et regarder l'erreur en rouge.
3. Si la sauvegarde est en cause : depuis la console, `localStorage.clear()` puis recharger. ⚠️ Cela efface la progression de **tous** les profils de ce poste.

**Ensuite** : une sauvegarde illisible ne devrait plus bloquer le jeu (DEBT-04 corrigé). Si ça arrive quand même, ouvrir une issue avec l'erreur de la console.

## 2. Le micro ne marche pas (jeu de lecture)

**Reconnaître** : message orange sous le mot à lire.

| Message | Cause | Action |
|---|---|---|
| Voice service unreachable | Pas d'internet, ou version `.exe` / Linux : le service de Google n'y est pas disponible (DEBT-13) | Faire jouer dans **Chrome ou Edge** (`npm run dev`), ou choisir un autre mini-jeu |
| Mic permission denied | Le navigateur ou Windows bloque le micro | Autoriser le micro dans les réglages du site (icône à gauche de l'adresse) ou dans Windows > Confidentialité > Microphone |
| No microphone found | Aucun micro branché ou reconnu | Brancher un micro, vérifier qu'il est choisi dans les réglages son de Windows |
| Mic not available here | Navigateur non compatible (Firefox, Safari…) | Passer sur Chrome ou Edge |

## 3. Pas de son

**Tout de suite**
1. Vérifier le volume dans les **Réglages** du jeu (Music Volume, SFX Volume). Il revient à sa valeur par défaut à chaque lancement.
2. Vérifier le volume de Windows et la sortie audio choisie.
3. La musique ne démarre qu'au premier combat : c'est normal, les navigateurs bloquent le son avant un clic.

**Bug connu** : les bruitages des combats (coup, mort du monstre, montée de niveau) ne s'entendent jamais, et la musique reste faible même au volume maximum (DEBT-26). Ce n'est pas un problème de réglage : inutile de chercher plus loin pendant la journée.

## 4. La progression d'un enfant a disparu ou s'est mélangée

**Tout de suite**
1. Vérifier le **profil actif** (1, 2 ou 3) : l'enfant joue peut-être sur un autre profil.
2. Vérifier qu'il est sur **le même poste et le même navigateur** : la sauvegarde est locale, elle ne suit pas l'enfant.

**Ensuite** : le mélange entre profils est corrigé (DEBT-03). Si ça arrive encore, noter les profils concernés et ouvrir une issue.

**Remettre un profil à zéro** : Réglages > Reset. Seul le profil actif est effacé.

## 5. Le `.exe` ne se lance pas

| Symptôme | Action |
|---|---|
| « Windows a protégé votre ordinateur » | Cliquer sur **Informations complémentaires**, puis **Exécuter quand même** (le `.exe` n'est pas signé) |
| L'antivirus supprime le fichier | Ajouter une exception, ou utiliser la version navigateur en attendant |
| Rien ne se passe | Retélécharger le `.exe` depuis les Releases, ou utiliser la version navigateur |

Dans le `.exe`, la console (F12) est désactivée. Pour voir les erreurs, reproduire le problème avec `npm run dev` ou `npm run electron:dev`.

## 6. Le jeu est lent

**Tout de suite** : fermer les autres onglets et applications, relancer le jeu.

**Ensuite** :
1. Ouvrir la console (F12) : la ligne `[performance] Jeu prêt en … ms` donne la durée du démarrage sur ce poste.
2. Si le démarrage est long, vérifier la connexion : l'écran de chargement attend au plus 10 s, puis le jeu démarre quand même.
3. Noter le mini-jeu et le moment où ça rame, et ouvrir une issue. La méthode de mesure est dans [PERFORMANCE.md](PERFORMANCE.md).

## 7. La CI est rouge

1. Ouvrir le run en échec sur le mirror et lire la première étape rouge.
2. Reproduire en local avec `npm run check`.
3. Rappel : **on ne merge jamais sur du rouge** (voir [CONTRIBUTING.md](../CONTRIBUTING.md)).

| Étape rouge | Cause probable | Correction |
|---|---|---|
| Format | Fichier pas formaté | `npm run format` puis commit |
| Lint | Erreur ESLint ou trop de warnings | Corriger le fichier indiqué |
| Build | Erreur d'import ou de syntaxe | Lire le fichier et la ligne indiqués |
| Tests | Un test casse | Lancer `npm test` en local et lire l'erreur |
| Couverture | Pas assez de tests sur le nouveau code | Ajouter des tests, **ne pas baisser les seuils** sans l'écrire dans DEBT.md |

## 8. Publier une version corrigée en urgence

1. Corriger sur une branche, PR, CI verte, relecture, merge (pas d'exception).
2. Créer un tag : `git tag vX.Y && git push origin vX.Y`.
3. La CI construit le `.exe` et le met dans les Releases (ADR 005).
4. Ajouter la ligne dans `CHANGELOG.md`.

## 9. Un enfant a signalé un bug

1. Retrouver le rapport là où il a été envoyé : salon Discord, dossier `bug-reports/` du serveur, boîte mail, ou fichier `bug-report-<date>.json` téléchargé sur le poste.
2. Lire `rapport.json` : la description, les étapes, le profil et la langue. Le fichier `erreurs.txt` donne les dernières erreurs du jeu.
3. Pour reproduire avec la même progression : copier les valeurs de `sauvegarde` dans le `localStorage` d'un navigateur de test (console F12).
4. Si l'envoi ne marche plus : voir [SIGNALEMENT_DE_BUGS.md](SIGNALEMENT_DE_BUGS.md), section « Si l'envoi échoue ».

## 10. Le quiz affiche « Pas d'Internet »

Le quiz prend ses questions sur l'API Open Trivia DB (ADR 009). Quand elle ne répond pas, il joue 10 questions de secours et l'écran le signale.

1. Vérifier la connexion : ouvrir https://opentdb.com/api.php?amount=1 dans le navigateur.
2. Si la page répond `"response_code":5` ou une erreur 429 : l'API n'accepte qu'une demande toutes les 5 secondes par adresse IP. Le jeu attend déjà 5 s et réessaie une fois. Attendre quelques secondes, puis relancer le quiz.
3. En développement (`npm run dev`), une erreur 429 dans la console est normale : React lance le chargement deux fois (StrictMode).
4. Si l'API ferme pour de bon : les questions de secours sont dans `src/services/questionsDeSecours.json`, on peut en ajouter.

## Après l'incident

- Ouvrir une issue : ce qui s'est passé, comment le reproduire, ce qui a été fait.
- Si c'est un problème de fond, l'ajouter dans [DEBT.md](DEBT.md).
- Si ce runbook n'a pas aidé, le compléter.