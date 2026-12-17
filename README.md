# Tarkov Tracker

Compagnon de bureau gratuit pour **Escape from Tarkov** : planque, quêtes, histoire, cartes
interactives et prix, en français, avec séparation PvP / PvE.

> Projet communautaire, **non affilié à Battlestate Games**. L'appli ne lit ni la mémoire du jeu ni
> ses fichiers d'installation et n'injecte rien dedans. Détail : [Confidentialité et sécurité](docs/confidentialite.md).

<p align="center">
  <img src="docs/screenshots/planque.png" alt="Planque : ce qu'il manque pour chaque module" width="49%">
  <img src="docs/screenshots/maps.png" alt="Maps : extracts, transits et quêtes sur la carte" width="49%">
  <img src="docs/screenshots/quetes.png" alt="Quêtes : suivi par marchand, filtre Kappa" width="49%">
  <img src="docs/screenshots/histoire.png" alt="Histoire : chapitres" width="49%">
</p>

<p align="center"><a href="https://robingraffinwebdevjr.github.io/tarkov-tracker/">Voir la démo en grand (carousel et plein écran)</a></p>

## Ce que fait l'appli

| Onglet              | À quoi il sert                                                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Planque**         | Ce qu'il manque pour monter chaque module, avec l'icône de chaque zone, ses prérequis (autres zones, marchands, compétences) et le coût estimé au prix moyen du marché aux puces.                                        |
| **Marché**          | Prix du flea, favoris, classement par prix par case.                                                                                                                                                                     |
| **Maps**            | Cartes avec extracts, transits, boss, quêtes en cours ou prévues et lieux de l'histoire. À l'ouverture, seuls les extracts sont affichés : le reste se coche. Plein écran disponible.                                    |
| **Loot**            | **Où trouver un objet** : cartes et points d'apparition, avec ce qu'il faut pour y accéder (accès libre ou clé nécessaire). **Clés** : prix au marché, portes ouvertes, loot possible à proximité, bouton vers la carte. |
| **Quêtes**          | Suivi par marchand, filtre Kappa, disponibilité selon le niveau et les prérequis. Recherche par nom, prérequis cachés (clés, arme imposée, tenue, heure du raid…) et récompenses prévues (XP, objets, réputation…).      |
| **Parcours**        | Tes quêtes regroupées en raids : les maps reliées par un transit s'enchaînent dans le même raid, avec objectifs, prérequis et bouton vers la carte.                                                                      |
| **Compétences**     | Les compétences par catégorie (liens vers le wiki pour les effets), maîtrise d'armes (EXP par arme) et calculateur de points entre deux niveaux.                                                                         |
| **Histoire**        | Les 10 chapitres (noms officiels, maps, lien vers le wiki) avec une progression fait / pas fait par chapitre.                                                                                                            |
| **À garder**        | Les objets à ne pas vendre : quêtes et planque, avec filtres.                                                                                                                                                            |
| **Prix**            | Raccourci en jeu : survole un objet, appuie sur la touche, le prix s'affiche à côté de la souris. **Alertes** : une notification quand le prix d'un objet passe sous ton prix visé ou baisse d'un pourcentage donné.     |
| **Scan inventaire** | En préparation : capture la fenêtre du jeu pour calibrer la reconnaissance.                                                                                                                                              |

Les objets affichent leur classe d'un coup d'œil : **Cl. 1 à 6** pour les gilets, casques et
armures, **P1 à P6** pour la pénétration des munitions.

En option (désactivé par défaut) : le **suivi automatique par les logs du jeu** met à jour tes
quêtes et ouvre la carte de la map quand un raid se charge. Il alimente aussi l'onglet
**Journal de jeu** : niveau, faction et prochain scav lus automatiquement, ping et pertes en
direct pendant un raid, historique des raids (map, durée, attente, transits, équipement de
départ), problèmes réseau et de chargement expliqués, gains réels des quêtes et ventes au marché
aux puces. Tout reste sur ta machine, sans pseudo, identifiant de compte en clair ni IP. Il est **expérimental**.

Ce qui est fixe, ce qui se met à jour tout seul et ce qui vient de ton PC, fonction par fonction :
[docs/statique-dynamique.md](docs/statique-dynamique.md).

État détaillé, architecture, mesures et prochaines étapes : [`docs/etat-du-projet.md`](docs/etat-du-projet.md).

## Installation

### Windows

1. Télécharge `tarkov-tracker-windows-x64.exe` dans les [Releases](../../releases/latest).
2. Lance-le : c'est un exécutable portable, rien à installer.
3. Le programme n'étant pas signé, Windows peut afficher « Windows a protégé votre ordinateur » :
   _Informations complémentaires_ → _Exécuter quand même_.

L'appli se met à jour depuis les Releases : elle prévient, et ne télécharge qu'après ton clic.
La mise à jour est vérifiée par empreinte SHA-256.

### macOS et Linux

Pas de version publiée pour l'instant. Tu peux compiler depuis les sources (voir
[Développement](docs/developpement.md)).

### Désinstallation

Ferme l'appli, supprime l'exécutable, puis les dossiers `%APPDATA%\tarkov-tracker` (progression,
caches) et, si tu as utilisé les images de quêtes, `Documents\Tarkov Tracker`.

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by
[SignPath Foundation](https://signpath.org). Candidature en cours : les versions publiées ne sont
pas encore signées. Rôles, confidentialité et détails : [Code signing policy](CODE_SIGNING_POLICY.md).

## Premiers pas

Le guide complet est dans [docs/utilisation.md](docs/utilisation.md). En bref :

1. Choisis ton mode de jeu (PvP ou PvE) : la progression est séparée.
2. Coche ta progression (planque, quêtes en cours) pour que les listes soient justes.
3. Tu suivais déjà ta progression sur TarkovTracker.org ? « Mes données », en bas du menu,
   la reprend avec un jeton d'API.
4. En jeu, passe en **fenêtré sans bordure** pour voir le raccourci prix par-dessus le jeu.

## Tes données

Ta progression reste sur ton ordinateur. L'appli ne demande aucun compte et n'enregistre ni ton pseudo ni ton identifiant de compte en
clair. Elle
contacte `json.tarkov.dev` et `assets.tarkov.dev` (données publiques), GitHub (mises à jour), le wiki
Escape from Tarkov (nouveautés du jeu), TarkovTracker.org (seulement si tu importes ta progression) et DeepL (seulement si tu ajoutes ta clé).
« Exporter mes données », en bas du menu, en écrit une copie dans un fichier JSON (progression PvP et PvE,
listes, ventes, alertes, historique des logs ; ni clé, ni jeton, ni chemin de dossier). « Importer un fichier exporté » le relit, avec
aperçu et différences avant de remplacer quoi que ce soit.

Détail des dossiers et des caches : [docs/donnees.md](docs/donnees.md).

## Contribuer

Les contributions sont bienvenues : données d'histoire, positions sur les cartes, corrections,
traductions. Voir [CONTRIBUTING.md](CONTRIBUTING.md) et [docs/developpement.md](docs/developpement.md).

```
npm install
npm run dev        # lance l'app (couper et relancer après toute modification de src/main ou src/preload)
npm test           # tests de la logique partagée
npm run typecheck
npx electron tools/icon/render.cjs   # régénère build/icon.{png,ico,icns} depuis tools/icon/icon.svg
```

L'icône de l'appli est un dessin original (`tools/icon/icon.svg`). Dans l'appli, le joueur peut
la remplacer par le portrait d'un boss (« Icône » en bas du menu) : les portraits sont téléchargés
depuis tarkov.dev à l'exécution et ne font pas partie du dépôt.

L'apparence se choisit aussi dans l'appli (« Thème » en bas du menu : cyberpunk par défaut, raid,
dossier, HUD, affiche, classique). Des illustrations de fond peuvent être déposées dans
`src/renderer/src/assets/art/` ; elles ne sont pas versionnées, par respect des droits des artistes.

## Licence

[MIT](LICENSE), pour le **code du dépôt** uniquement. Les contenus du jeu (noms, images, données)
restent la propriété de Battlestate Games et de leurs auteurs. Les contenus tiers que l'appli
télécharge ou embarque (cartes SVG sous CC BY-NC-SA, polices, OCR) ont leurs propres licences :
voir [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Remerciements et sources

- [tarkov.dev](https://tarkov.dev) : données de jeu, cartes et positions (projet communautaire).
- [Wiki Escape from Tarkov](https://escapefromtarkov.fandom.com) : l'appli y renvoie par des liens
  (chapitres, compétences) ; aucun de ses textes ni de ses images n'est redistribué.

_Escape from Tarkov est une marque de Battlestate Games. Cet outil n'est ni approuvé ni soutenu
par eux. Utilise-le à tes propres risques._
