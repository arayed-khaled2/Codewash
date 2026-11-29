# Décisions d'architecture (ADR)

Un ADR (Architecture Decision Record) explique une décision importante : le problème, ce qu'on a choisi, ce qu'on a écarté et pourquoi. Le but est que la prochaine équipe comprenne nos choix sans avoir à nous demander.

| N° | Décision | Statut |
|---|---|---|
| [001](001-vitest.md) | Vitest comme outil de test | Acceptée |
| [002](002-ci-sur-mirror.md) | CI sur un mirror privé | Acceptée |
| [003](003-tests-de-caracterisation.md) | Tests de caractérisation avec snapshots | Acceptée |
| [004](004-seuils-de-couverture.md) | Seuils de couverture en cliquet | Acceptée |
| [005](005-build-exe-sur-tag.md) | Construction du .exe seulement sur un tag | Acceptée |
| [006](006-traduction.md) | Traduction avec des fichiers JSON et un petit module maison | Acceptée |
| [007](007-signalement-de-bugs.md) | Signalement de bugs : webhook configurable, avec l'email et le fichier en secours | Acceptée |
| [008](008-performance.md) | Performance : écran de chargement immédiat et fichiers allégés | Acceptée |
| [009](009-quiz-trivia.md) | Quiz : API Open Trivia DB, en dehors des niveaux et des succès | Acceptée |

Pour ajouter un ADR : copier le modèle ci-dessous dans un nouveau fichier numéroté.

    # NNN — Titre
    Date : JJ/MM/AAAA — Statut : Proposée / Acceptée / Remplacée par NNN
    ## Contexte
    ## Décision
    ## Alternatives écartées
    ## Conséquences