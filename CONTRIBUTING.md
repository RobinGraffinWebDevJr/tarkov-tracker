# Contribuer

Merci de vouloir aider ! Ce projet est fait par et pour la communauté d'Escape from Tarkov.

## Où aider

- **Données d'histoire** : étapes manquantes, erreurs, positions sur les cartes.
- **Positions** : coordonnées des étapes sans position connue.
- **Corrections** : bugs, textes, traductions.
- **Tests réels en jeu** : retours sur le suivi par les logs et le raccourci prix (voir ci-dessous).

## Signaler un bug ou proposer une idée

Ouvre une [issue](../../issues) avec : ta version de l'appli, ton système, ce que tu as fait et ce
que tu attendais. Pour le suivi par les logs, joins un **extrait** du log en retirant ton pseudo, ton
identifiant de compte et ton adresse IP.

## Proposer un changement

1. Fais une branche à partir de `main`.
2. Lance `npm test`, `npm run typecheck` et `npm run lint` : ils doivent passer (la CI les exige
   avant toute release).
3. Formate avec `npm run format`.
4. Ouvre une pull request en expliquant le **pourquoi** du changement.

Les détails techniques sont dans [docs/developpement.md](docs/developpement.md).

## Règles du projet

- **Pas de lecture de la mémoire du jeu, pas d'injection, pas de lecture des fichiers d'installation.**
  Les contributions qui en font l'usage seront refusées.
- Toute fonction qui lit ou écrit près du jeu reste **optionnelle, désactivée par défaut** et en
  lecture seule.
- **Pas d'images ni de textes recopiés du wiki** (licence CC BY-NC-SA) ni de contenu protégé dans
  le dépôt : on lie la page du wiki. Voir [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Les identifiants d'étapes d'histoire ne changent jamais.
- Les textes de l'appli sont en français.
