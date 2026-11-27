# 007 — Signalement de bugs : webhook configurable, avec l'email et le fichier en secours

Date : 27/11/2026 — Statut : Acceptée

## Contexte

Le bouton bug du menu principal n'affichait qu'un message. Le sujet demande :
- que le contact qui reçoit les rapports soit **configurable** ;
- d'envoyer un **rapport complet** : description, captures d'écran, fichiers du jeu, journal d'erreurs ;
- de savoir **comment l'envoyer** et **comment tester qu'il a été reçu**.

Contraintes : le jeu tourne sans serveur (navigateur ou `.exe` Electron), il est utilisé par des enfants, et le contact est réglé par un parent ou un enseignant qui n'est pas développeur.

## Décision

**Trois moyens d'envoi, choisis automatiquement selon ce qui est réglé** (`moyenEnvoi` dans `src/services/bugReport.js`) :

| Réglé | Moyen | Ce qui se passe |
|---|---|---|
| Une adresse de serveur (webhook) | `webhook` | Envoi direct en `multipart/form-data` : un message + `rapport.json` + `erreurs.txt` + les captures |
| Seulement un email | `email` | Le rapport complet est téléchargé dans un fichier, puis l'application mail s'ouvre avec un message prêt (un lien `mailto:` ne peut pas joindre de fichier) |
| Rien | `fichier` | Le rapport est téléchargé, pour être transmis à la main |

- **Le contact se règle dans le jeu** (Réglages > Rapports de bug), sans fichier à modifier ni recompilation. Il est sauvegardé dans `bugReportContact_v1`. Des valeurs par défaut peuvent être données au build (`VITE_BUG_REPORT_URL`, `VITE_BUG_REPORT_EMAIL`, voir `.env.example`).
- **Le format d'envoi est celui des webhooks Discord** (`payload_json` + `files[n]`) : une équipe peut recevoir les rapports dans un salon Discord sans écrire de serveur.
- **Un petit serveur de réception est fourni** (`scripts/bug-report-receiver.mjs`, lancé avec `npm run bug-server`, sans dépendance). Il range chaque rapport dans son propre dossier. Il sert à tester en local et peut tourner sur une machine de l'école.
- **Le journal d'erreurs** (`src/services/errorLog.js`) garde en mémoire les 50 dernières erreurs (`console.error`, `console.warn`, erreurs non attrapées, promesses rejetées). Rien ne part sans action du joueur.
- **Le joueur garde la main** : il peut décocher la sauvegarde et le journal d'erreurs, et la fenêtre lui dit où le rapport va partir.
- **Si le serveur ne répond pas**, la fenêtre propose d'enregistrer le rapport dans un fichier : le rapport n'est jamais perdu.

## Comment on teste que le rapport est reçu

1. **Tests unitaires** (`src/services/__tests__/bugReport.test.js`) : le contenu du rapport, le corps de la requête, et les réponses du serveur (accepté, refusé, réseau coupé) avec un faux `fetch`.
2. **Test de bout en bout** (`scripts/__tests__/bug-report-receiver.test.js`) : on démarre le vrai serveur de réception, le code du jeu lui envoie un rapport avec le vrai `fetch`, puis on vérifie **sur le disque** que `rapport.json`, `erreurs.txt` et la capture sont arrivés, octet par octet.
3. **Test à la main** : voir [SIGNALEMENT_DE_BUGS.md](../SIGNALEMENT_DE_BUGS.md).

## Alternatives écartées

- **Service d'email (EmailJS, SendGrid…)** : demande un compte, une clé dans le code du jeu, et ajoute une dépendance à un service tiers.
- **Créer une issue GitHub depuis le jeu** : il faudrait un jeton GitHub dans le code, lisible par tout le monde.
- **Seulement `mailto:`** : impossible de joindre des fichiers, donc ni captures ni sauvegarde.
- **Capture d'écran automatique** (`getDisplayMedia`) : demande une autorisation au navigateur et ne marche pas pareil dans Electron. Le joueur choisit ses captures avec un sélecteur de fichiers.

## Conséquences

- L'adresse du webhook est stockée dans le navigateur : quelqu'un qui ouvre les outils de développement peut la lire et envoyer de faux rapports. Pas de limite d'envoi non plus. Noté en DEBT-29.
- Le rapport contient la sauvegarde du jeu (niveaux, noms des profils). C'est pour ça que la case est visible et décochable.
