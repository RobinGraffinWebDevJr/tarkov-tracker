# Confidentialité et sécurité

Cette page dit précisément ce que l'appli fait et ne fait pas avec ton jeu et ton ordinateur.

## Ce que l'appli ne fait pas

- Elle **ne lit pas la mémoire** du jeu et n'a aucun accès à son processus.
- Elle **n'injecte rien** dans le jeu et ne modifie aucun de ses fichiers.
- Elle **ne lit pas les fichiers d'installation** du jeu (exécutables, ressources, configuration).
- Elle **n'intercepte pas le trafic réseau** du jeu.
- Elle ne demande **aucun compte** ni identifiant du jeu et ne collecte aucune donnée sur toi.

## Ce qu'elle fait

| Fonction                                      | Source                                                                                               | Quand                                                         |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Données de jeu (quêtes, cartes, objets, prix) | Fichiers publics de `json.tarkov.dev` et `assets.tarkov.dev`                                         | Au lancement, avec cache                                      |
| Raccourci prix                                | Capture de **ton écran** autour de la souris, lue par OCR en local                                   | Quand tu appuies sur la touche                                |
| Scan inventaire                               | Capture de la fenêtre du jeu, enregistrée sur ton disque                                             | Quand tu lances une session de scan                           |
| Suivi par les logs                            | **Fichiers de logs que le jeu écrit**, en lecture seule (`application…log` et `notifications…log`)   | Seulement si tu l'actives, après avoir choisi le dossier      |
| Alertes de prix                               | Mêmes prix publics que le raccourci prix ; notification du système en local                          | Seulement s'il existe une alerte, toutes les 5 minutes        |
| Nouveautés du tracker et du jeu               | API GitHub Releases (tracker) et API MediaWiki du wiki Escape from Tarkov (jeu)                      | Au lancement, puis toutes les 3 heures                        |
| Traduction du changelog (facultative)         | **Texte public du changelog** envoyé à DeepL avec **ta** clé d'API                                   | Seulement si tu colles une clé, une seule fois par texte      |
| Import de progression (facultatif)            | Ton jeton d'API, envoyé à `api.tarkovtracker.org` pour lire ta progression ; il n'est pas enregistré | Seulement quand tu cliques sur « Importer »                   |
| Suivi de tes signalements (facultatif)        | Le numéro d'issue, demandé à `api.github.com` sans compte ni jeton                                   | À l'ajout, puis au lancement tant qu'elle est ouverte         |
| Position par capture (facultative)            | Le **nom** des nouvelles captures du dossier que tu choisis, lu sur ta machine ; rien n'est envoyé   | Seulement si tu l'actives                                     |
| Étages des cartes                             | Téléchargement d'un fichier public de tarkov.dev sur GitHub ; rien n'est envoyé                      | Avec les données des cartes                                   |
| Mises à jour                                  | API GitHub Releases                                                                                  | Vérification régulière, téléchargement seulement sur ton clic |

Tout le traitement (OCR, progression, listes) se fait **sur ton ordinateur**. Rien de ce que tu
renseignes n'est envoyé ailleurs.

## À propos de la traduction DeepL

Elle est **désactivée tant que tu n'as pas collé ta propre clé** DeepL (onglet Nouveautés, vue « Du
jeu »). Seul le texte public du changelog du wiki est envoyé, jamais tes données de jeu ni ta
progression. Chaque texte n'est traduit qu'une fois (cache sur ton disque) et l'appli vérifie le
quota restant avant chaque envoi pour rester sous le plafond gratuit. La clé est chiffrée avec le
système quand c'est possible, et n'est jamais montrée à l'interface. « Retirer la clé » la supprime.

## À propos des logs

Le suivi par les logs est **désactivé par défaut**. Quand tu l'actives, l'appli te demande de
désigner toi-même le dossier du jeu : elle ne le cherche ni dans le registre ni sur le disque. Elle
ne lit que deux types de fichiers de logs et n'écrit rien dedans.

Lire ces logs est une pratique courante dans la communauté, mais **Battlestate Games ne l'a pas
validée pour cet outil** et nous ne pouvons pas parler en son nom. Si tu as un doute, n'active pas
cette option : tout le reste de l'appli fonctionne sans elle.

## À propos de la capture d'écran

La capture sert à lire du texte à l'écran, comme le ferait un outil de capture classique. Sur macOS,
le système demande l'autorisation « Enregistrement de l'écran ». Sur Windows, le jeu doit être en
fenêtré ou sans bordure pour être capturé.

## Mises à jour

Disponibles pour l'exécutable portable Windows uniquement. Le fichier téléchargé est comparé à
l'empreinte SHA-256 publiée avec la release avant de remplacer l'exécutable.

## Avertissement

Projet communautaire non affilié à Battlestate Games. Utilisation à tes propres risques : nous ne
pouvons pas garantir la position de l'éditeur sur les outils tiers ni leur compatibilité avec les
règles du jeu, présentes ou futures.

## Signaler un problème de sécurité

Ouvre une [issue](../../issues) sans y mettre d'information personnelle, ou contacte le mainteneur
via son profil GitHub.
