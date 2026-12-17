# Ce qui est fixe, ce qui se met à jour

Cette page dit, pour chaque fonction et chaque donnée du tracker, **d'où elle vient** et **à quel
point tu peux t'y fier** après un patch du jeu.

## Les quatre natures de donnée

| Nature                 | Ce que c'est                                                                    | Se met à jour                                                      |
| ---------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Statique**           | Écrite dans l'appli (compétences, chapitres d'histoire, règles de calcul…)      | Seulement avec une **nouvelle version** de l'appli                 |
| **Dynamique en ligne** | Téléchargée (tarkov.dev, wiki) puis gardée en cache sur ton disque              | Toute seule, selon la durée du cache ; hors ligne : dernière copie |
| **Lue sur ton PC**     | Lue dans des fichiers que **le jeu écrit pour toi** (logs, captures d'écran)    | En direct, **si tu actives l'option**                              |
| **Saisie par toi**     | Ta progression, tes alertes, tes réglages. Elle reste sur ton disque, par mode. | Quand tu la modifies (ou par import)                               |

L'appli **ne lit ni la mémoire du jeu ni ses fichiers d'installation** (assets, DLL) : voir
[confidentialite.md](confidentialite.md).

## Par fonction

| Onglet               | Dynamique en ligne                                                                 | Statique (dans l'appli)                                                    | Lue sur ton PC / saisie par toi                                                       |
| -------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Quêtes**           | Liste, objectifs, prérequis, récompenses, textes traduits                          | Traductions FR de secours ; légendes d'images de lieux                     | Statut des quêtes (saisi, ou lu dans les logs si activé) ; images que tu enregistres  |
| **Parcours**         | Calculé à partir des quêtes et des cartes                                          | Règles de regroupement des raids                                           | Tes quêtes « en cours »                                                               |
| **Histoire**         | —                                                                                  | **Chapitres, ordre, maps, liens du wiki, positions des lieux**             | Chapitres cochés                                                                      |
| **Compétences**      | —                                                                                  | **Liste, catégories, liens du wiki, formule de points entre deux niveaux** | Tes niveaux                                                                           |
| **Planque**          | Modules, prérequis, coûts, prix                                                    | Règles de priorité                                                         | Niveau de tes modules, inventaire que tu renseignes                                   |
| **Maps**             | Extracts, transits, boss, quêtes, loot, tuiles, hauteurs des étages, durée du raid | **Rotation et bounds de chaque carte**                                     | Position (nom des captures d'écran, si activé), quêtes cochées                        |
| **Loot**             | Points d'apparition, clés, portes, prix des clés                                   | Estimation « loot proche d'une porte » (calcul, pas une donnée du jeu)     | —                                                                                     |
| **À garder**         | Calculé à partir des quêtes et de la planque                                       | Règles de filtre                                                           | Tes quêtes et modules                                                                 |
| **Marché**           | Prix, variation 48 h, courbe 7 jours                                               | Règle du conseil (écart d'au moins 5 % du prix habituel)                   | Favoris, **Mes ventes** (saisies à la main)                                           |
| **Prix** (raccourci) | Prix du flea                                                                       | **Classes d'armure 1 à 6 et paliers de pénétration**                       | Lecture de l'écran autour de la souris (OCR local, si activé) ; alertes de prix       |
| **Scan inventaire**  | Liste des objets reconnaissables                                                   | —                                                                          | Captures de la fenêtre du jeu (en préparation)                                        |
| **Journal de jeu**   | Prix et noms pour interpréter les ventes                                           | Explications des problèmes réseau et de chargement                         | **Tout vient des logs** (niveau, faction, raids, gains, ventes), désactivé par défaut |
| **Minuteurs**        | Durée du raid de la carte                                                          | Seuils d'alerte à 10 et 5 minutes avant la fin                             | Début du raid et délai scav lus dans les logs, ou lancés à la main                    |
| **Nouveautés**       | Changelog du jeu (wiki), traduction DeepL facultative avec ta clé                  | —                                                                          | —                                                                                     |
| **Import / export**  | Import depuis TarkovTracker.org avec ton jeton (non conservé)                      | —                                                                          | Export et réimport de tes données                                                     |

## Par donnée

La colonne « Cache » est le temps pendant lequel l'appli réutilise sa copie avant de retélécharger.

### Dynamique en ligne

| Donnée                                        | Source                                | Cache                                |
| --------------------------------------------- | ------------------------------------- | ------------------------------------ |
| Prix, items, planque                          | tarkov.dev (JSON statiques)           | 15 minutes                           |
| Quêtes et leurs traductions                   | tarkov.dev                            | 6 heures                             |
| Cartes : extracts, transits, boss, loot, clés | tarkov.dev                            | 6 heures                             |
| Hauteurs des étages                           | Carte interactive tarkov.dev (GitHub) | 6 heures                             |
| Plans SVG des cartes                          | assets.tarkov.dev                     | 7 jours                              |
| Tuiles des cartes                             | assets.tarkov.dev                     | 30 jours                             |
| Portraits de boss (icônes d'appli)            | tarkov.dev                            | 7 jours                              |
| Liste d'objets du scan                        | tarkov.dev                            | 24 heures                            |
| Changelog du jeu                              | Wiki Escape from Tarkov               | 3 heures                             |
| Historique de prix (ventes, alertes)          | tarkov.dev                            | 15 minutes                           |
| Vérification des alertes de prix              | tarkov.dev                            | toutes les 5 minutes (appli ouverte) |

Hors ligne, l'appli montre la dernière copie connue. Les alertes ne se déclenchent que tant que
l'appli est ouverte.

### Statique : écrite dans l'appli

Ces données **vieillissent à chaque patch** : elles sont suivies par `npm run check-data` et le
registre `STATIC_DATA` (`src/shared/datasources.ts`). Les pages **Compétences** et **Histoire**
affichent un bandeau quand la leur est à revérifier. `npm run check-data` compare la liste des compétences, les seuils de maîtrise et la pose des cartes à tarkov.dev, mais **l'appli ne les télécharge pas** : une correction n'arrive qu'avec une nouvelle version. Procédure détaillée :
[donnees-statiques.md](donnees-statiques.md).

| Donnée                                     | Contrôle par script        | Vérifiée tous les |
| ------------------------------------------ | -------------------------- | ----------------- |
| Compétences (liste) et seuils de maîtrise  | En partie (API tarkov.dev) | 45 jours          |
| Chapitres d'histoire                       | À la main                  | 45 jours          |
| Positions des lieux d'histoire             | À la main                  | 30 jours          |
| Traductions françaises (dictionnaire)      | Oui                        | 30 jours          |
| Cartes : bounds et rotation                | Oui (carte tarkov.dev)     | 30 jours          |
| Classes d'armure et paliers de pénétration | À la main                  | 90 jours          |
| Légendes d'images de lieux de quêtes       | À la main                  | 90 jours          |
| Filtre des portraits de boss               | Oui                        | 60 jours          |

Les **règles de calcul** (priorités de la planque, formule des compétences, seuils des conseils et
des minuteurs) sont aussi dans l'appli, mais elles ne dépendent pas d'un patch : elles ne changent
qu'avec une version de l'appli.

### Lue sur ton PC

| Donnée                                                          | D'où                                                         | Condition                                |
| --------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------- |
| Niveau, faction, raids, durées d'attente, gains, ventes, réseau | 6 types de fichiers de logs que le jeu écrit                 | **Option désactivée par défaut**         |
| Position en raid                                                | **Nom** des captures d'écran du dossier que tu désignes      | Option désactivée par défaut             |
| Prix d'un objet à l'écran                                       | Capture de la zone autour de la souris, lue par OCR en local | Seulement quand tu appuies sur la touche |

Ce qui n'est **pas** disponible, parce que le jeu ne l'écrit nulle part : la construction de la
planque, ton inventaire en direct, ce qui se passe pendant un raid. La planque et l'inventaire
restent donc à renseigner (ou à scanner).

## Ce à quoi t'attendre

- **Après un patch**, prix, quêtes, cartes et loot suivent tarkov.dev dans les heures qui suivent.
  Si tarkov.dev n'est pas à jour, nous non plus.
- **Compétences, histoire et positions d'histoire** peuvent avoir du retard : lis le bandeau.
- **Sans logs activés**, rien n'est lu dans le jeu : tout ce qui est « suivi automatique » reste à
  la main.
- **Ce qui sort de ton PC** : les téléchargements ci-dessus, plus ce que tu déclenches toi-même
  (DeepL avec ta clé, import TarkovTracker.org avec ton jeton, signalement de bug). Détail :
  [confidentialite.md](confidentialite.md).
