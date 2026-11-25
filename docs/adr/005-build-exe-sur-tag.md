# 005 Construction du .exe seulement sur un tag

Date : 23/11/2026 — Statut : Acceptée

## Contexte
La workflow reçue `build-exe.yml` construisait le `.exe` Windows et créait une release GitHub à chaque push sur `main`. Problèmes : une machine Windows coûte deux fois plus de minutes, chaque merge créait une release inutile, et le nom de la release utilisait le numéro du run au lieu d'un vrai numéro de version (DEBT-17).

## Décision
La workflow ne se lance plus qu'à la main (onglet Actions) ou quand on pousse un tag de version (`v1.0`, `v2.0`…). La release prend le nom du tag. La version de Node est lue dans `.nvmrc`, comme pour la CI.

## Alternatives écartées
- **Supprimer la workflow** : on perdrait la construction automatique du `.exe`.
- **La garder sur chaque push** : trop de minutes consommées et des releases en trop.

## Conséquences
Pour publier une version :

    git tag v1.0
    git push origin v1.0