# Signalement de bugs

Le bouton **🐞** en bas à droite de l'écran principal permet à un enfant, un parent ou un enseignant d'envoyer un rapport de bug complet. Ce guide explique comment l'utiliser, comment choisir qui reçoit les rapports et comment vérifier que tout marche.

Les raisons de ces choix sont dans l'[ADR 007](adr/007-signalement-de-bugs.md).

## 1. Envoyer un rapport (joueur)

1. Cliquer sur 🐞 en bas à droite.
2. Décrire ce qui s'est passé (au moins 10 caractères), et si possible comment refaire le bug.
3. Ajouter des captures d'écran si on en a (5 au maximum).
4. Laisser cochées « Joindre ma sauvegarde » et « Joindre le journal d'erreurs » : ce sont les infos les plus utiles pour corriger. On peut les décocher.
5. Cliquer sur **Envoyer le rapport**. La fenêtre indique avant l'envoi où le rapport va partir.

## 2. Ce que contient un rapport

| Élément | Détail |
|---|---|
| `rapport.json` | Description, étapes, nom de la personne, date, version du jeu, navigateur, taille de l'écran, langue, profil actif |
| Sauvegarde | Tout ce que le jeu a enregistré sur ce poste (si la case est cochée). L'adresse du serveur des rapports n'y est jamais |
| `erreurs.txt` | Les 50 dernières erreurs du jeu (si la case est cochée) |
| Captures | Les images choisies par la personne |

## 3. Choisir qui reçoit les rapports (parent, enseignant)

Dans le jeu : **Réglages** (roue dentée en haut à gauche) > **Rapports de bug**, puis **Enregistrer**.

| Ce qu'on remplit | Ce qui se passe à l'envoi |
|---|---|
| Une adresse de serveur | Le rapport part directement vers ce serveur |
| Seulement un email | Le rapport est téléchargé dans un fichier, puis l'application mail s'ouvre : il reste à joindre le fichier et à envoyer |
| Rien | Le rapport est téléchargé dans un fichier, à transmettre à la main |

### Option A : recevoir les rapports dans Discord

1. Dans un salon Discord : **Modifier le salon** > **Intégrations** > **Webhooks** > **Nouveau webhook** > **Copier l'URL du webhook**.
2. Coller cette adresse dans le jeu, champ « Adresse du serveur (webhook) ».
3. Chaque rapport arrive dans le salon, avec `rapport.json`, `erreurs.txt` et les captures en pièces jointes.

⚠️ Cette adresse permet à n'importe qui de poster dans le salon : ne la partagez pas, et utilisez un salon dédié aux rapports (DEBT-29).

### Option B : recevoir les rapports sur un ordinateur

```bash
npm run bug-server
```

Le serveur affiche son adresse (`http://localhost:8787`). La mettre dans le jeu. Chaque rapport reçu est rangé dans `bug-reports/<date>/`.

On peut changer le port et le dossier : `PORT=9000 BUG_REPORTS_DIR=/chemin/rapports npm run bug-server`.

### Valeurs par défaut au moment du build

Pour livrer le jeu avec un contact déjà réglé, copier `.env.example` en `.env` et remplir `VITE_BUG_REPORT_URL` et/ou `VITE_BUG_REPORT_EMAIL` avant `npm run build`. Un réglage fait dans le jeu reste prioritaire.

## 4. Vérifier que les rapports sont bien reçus

**Automatiquement** : `npm test` lance un test de bout en bout (`scripts/__tests__/bug-report-receiver.test.js`). Il démarre le serveur de réception, envoie un vrai rapport et vérifie sur le disque que chaque fichier est arrivé.

**À la main** :

1. Dans un terminal : `npm run bug-server`.
2. Dans un autre : `npm run dev`, puis ouvrir le jeu.
3. Réglages > Rapports de bug > adresse `http://localhost:8787` > Enregistrer.
4. 🐞 > décrire un faux bug > ajouter une image > Envoyer.
5. Le jeu affiche « Rapport envoyé. Merci ! », et le terminal du serveur affiche `Rapport reçu : bug-reports/...`.
6. Ouvrir ce dossier : `rapport.json`, `erreurs.txt` et l'image doivent y être.

## 5. Si l'envoi échoue

- « Impossible de joindre le serveur » : vérifier la connexion et l'adresse dans les Réglages. Le bouton **Enregistrer le rapport dans un fichier** permet de ne rien perdre.
- « Le serveur a refusé le rapport » : l'adresse est sûrement fausse ou le webhook a été supprimé.
- Voir aussi le [RUNBOOK](RUNBOOK.md).
