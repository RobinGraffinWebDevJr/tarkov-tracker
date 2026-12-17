# Données et dossiers

## Sources

| Donnée                                    | Origine                                                                            |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| Items, prix, planque, quêtes, traductions | `https://json.tarkov.dev` (fichiers JSON statiques)                                |
| Cartes, tuiles et positions               | `https://assets.tarkov.dev` et la carte interactive de tarkov.dev                  |
| Clés, portes à clé, loot au sol           | `https://json.tarkov.dev` (cartes : `locks`, `lootLoose`, `lootContainers`)        |
| Récompenses de quêtes, icônes de planque  | `https://json.tarkov.dev` (`finishRewards`, `imageLink`)                           |
| Compétences, maîtrise d'armes             | Wiki Escape from Tarkov (page de chaque compétence et « Weapon mastery »), traduit |
| Chapitres d'histoire                      | Rédigés à partir du wiki Escape from Tarkov (liens vers chaque page)               |
| Positions des étapes d'histoire           | Portes verrouillées des cartes tarkov.dev (exactes) ou secteur approximatif        |
| Traduction du changelog (facultative)     | API DeepL, avec la clé du joueur (quota gratuit contrôlé avant chaque envoi)       |
| Import de progression (facultatif)        | API TarkovTracker.org (`GET /progress`), avec le jeton du joueur, non conservé     |
| Changelog du jeu                          | API MediaWiki du wiki Escape from Tarkov, page Changelog (CC BY-NC-SA)             |
| Mises à jour                              | Releases GitHub du dépôt                                                           |

Le loot et les clés viennent des points d'apparition de tarkov.dev : il n'y a **ni probabilité ni
contenu des pièces**. Le loot « proche d'une porte » est une estimation.

Les histoires n'ont pas de coordonnées dans les données publiques : les étapes sans position
restent dans la liste, avec leur description, et sont signalées comme « position pas encore
connue ».

## Caches

Les données téléchargées sont gardées 15 minutes (prix) ou plus longtemps (quêtes, cartes) dans le
dossier de données de l'appli, pour fonctionner hors ligne avec la dernière version connue.

## Dossiers sur ton ordinateur

| Dossier                                                      | Contenu                                                                             |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Données de l'appli (`%APPDATA%\tarkov-tracker` sous Windows) | Progression (planque, quêtes, histoire) par mode, alertes de prix, réglages, caches |
| `Documents/Tarkov Tracker/prix`                              | Captures du raccourci prix                                                          |
| `Documents/Tarkov Tracker/scans`                             | Sessions du scan inventaire                                                         |
| `Documents/Tarkov Tracker/images-quetes`                     | Images de lieux de quêtes que tu y enregistres toi-même                             |

Tu peux supprimer ces dossiers à tout moment : ils sont recréés au besoin.

## Images du wiki

Les images du wiki sont protégées par leurs auteurs : elles ne sont pas incluses dans le dépôt ni
dans l'appli. L'appli affiche seulement celles que tu enregistres toi-même dans
`images-quetes`.

Les données écrites à la main (compétences, histoire, positions…) et leur contrôle sont décrites
dans [donnees-statiques.md](donnees-statiques.md). Le tableau de ce qui est fixe et de ce qui se met
à jour, fonction par fonction, est dans [statique-dynamique.md](statique-dynamique.md).
