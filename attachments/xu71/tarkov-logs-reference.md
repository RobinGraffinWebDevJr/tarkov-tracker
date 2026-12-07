# Ce que contiennent les logs d'Escape from Tarkov : référence pour le tracker

> Analyse en **lecture seule** de `C:\Battlestate Games\Escape from Tarkov\Logs`.
> Corpus : 163 sessions du format actuel (de `1.0.0.2` du 08/12/2025 à `1.3.5.1.48982` du 07/12/2026), mode PvE. Aucun fichier du jeu n'a été modifié.
> Les valeurs personnelles (pseudo, identifiants de compte et de profil, IP, tokens) ont été **remplacées par des placeholders** dans ce document.

## 1. Résumé : ce que le tracker peut récupérer

| Donnée | Disponible ? | Source | Déjà exploité ? |
|---|---|---|---|
| Quête commencée / terminée / ratée | Oui | `push-notifications` : `ChatMessageReceived` types 10 / 12 / 11 | Oui |
| Mode de session (PvE / PvP) | Oui | `application` : `Session mode: Pve` | Oui |
| Carte du raid, début et fin de raid | Oui | `application` + `push-notifications` | Oui |
| **Niveau du personnage** | **Oui** | `GroupMatchRaidReady` → `extendedProfile.Info.Level` | Non |
| **Faction (Usec / Bear)** | Oui | `Info.Side` | Non |
| **Édition du jeu** | Oui | `Info.GameVersion` (`unheard_edition`) | Non |
| **Niveau de prestige** | Oui | `Info.PrestigeLevel` | Non |
| **Cartes débloquées** | Oui | `Info.unlockedLocations` | Non |
| **Santé, énergie, hydratation** avant raid | Oui | `Info.Health` | Non |
| **Équipement porté au départ du raid** | Oui | `PlayerVisualRepresentation.Equipment.Items` | Non |
| **Récompenses de quête** (objets, roubles) | Oui | `ChatMessageReceived` type 12 → `message.items.data[]` | Non |
| **Ventes au marché aux puces** | Oui | `RagfairOfferSold` + message type 4 | Non |
| **Réputation du marché aux puces** | Oui | `RagfairNewRating` | Non |
| **Retours d'assurance** | Probable | `ChatMessageReceived` types 8 et 2 | Non |
| **Transits entre cartes** | Oui | `application` : `[Transit]` | Non |
| **Ping et perte de paquets par raid** | Oui | `network-connection` : `Statistics (rtt, lose…)` | Non |
| **Serveur et code du raid** | Oui | `UserConfirmed` / `UserMatchOver` | Non |
| Compétences, stats K/D, survie, XP, argent, inventaire, stash, état des zones de la planque | **Non** | Absent des logs | n/a |

### Le point clé sur le niveau
Le niveau n'apparaît **pas** dans un journal « profil » dédié. Il est transporté par la notification `GroupMatchRaidReady`, envoyée à chaque mise en file d'un raid. Il n'est donc connu que **quand on lance un raid**, et seul le dernier niveau vu est fiable.

Sur ce corpus, le niveau évolue de façon cohérente : 26 le 14/01/2026, 29 le 24/01, 42 le 03/12, 44 le 06/12/2026. Il reste donc exact en pratique.

---

## 2. Format général

Toutes les lignes ont le même format :

```
AAAA-MM-JJ HH:MM:SS.mmm|<version>|<niveau>|<composant>|<message>
```

- `<niveau>` vaut `Info`, `Warn` ou `Error`.
- Les messages peuvent s'étendre sur plusieurs lignes, par exemple un bloc JSON indenté. Une entrée se termine quand la ligne suivante commence par un horodatage.
- Un dossier de session est créé à chaque lancement du jeu : `log_AAAA.MM.JJ_HH-MM-SS_<version>/`.
- Chaque fichier est découpé en `_000.log`, `_001.log`… quand il devient gros.
- Les mêmes entrées sont **dupliquées dans `output_000.log`**, le plus gros fichier (environ 470 Mo au total). Il vaut mieux lire les fichiers spécialisés.

### Fichiers présents dans une session récente

| Fichier | Contenu | Utile pour le tracker ? |
|---|---|---|
| `push-notifications_000.log` | Toutes les notifications serveur en JSON | **Oui, c'est la mine d'or** |
| `application_000.log` | Cycle de vie du jeu : mode, matching, chargement de carte, transits | Oui |
| `backend_000.log` | Appels HTTP au serveur (URL et temps uniquement, **sans corps**) | Un peu (voir §6) |
| `network-connection_000.log` | Connexion au serveur de raid, ping et perte de paquets | Oui (qualité réseau) |
| `network-messages_000.log` | Compteurs réseau bruts | Non |
| `inventory_000.log` | Opérations d'inventaire refusées par le serveur | Marginal |
| `insurance*.log` | « Items to insure does not contain… » | Marginal |
| `player_000.log`, `errors_000.log` | Erreurs de jeu | Non |
| `aiData` / `aiErrors` | Réglages des bots incohérents côté backend (~478 000 lignes) | Non |
| `files-checker`, `spatial-audio`, `backendCache`, `seasons`… | Technique | Non |

---

## 3. `push-notifications` : les événements

Format d'une entrée :

```
2026-12-06 17:56:31.512|1.3.5.1.48982|Info|push-notifications|Got notification | <TypeNotif>
{
  "type": "<typeJson>",
  "eventId": "<id 24 hex>",
  ...
}
```

Fréquence observée sur 163 sessions :

| Type JSON | Occurrences | Rôle |
|---|---:|---|
| `new_message` (`ChatMessageReceived`) | 523 | Messages de marchands et du système : **quêtes, flea, assurance** |
| `groupMatchRaidNotReady` | 385 | Un joueur du groupe n'est plus prêt |
| `groupMatchRaidReady` | 261 | Prêt à lancer : **contient le profil du joueur** |
| `userConfirmed` | 208 | Le raid est trouvé : serveur, carte, code |
| `groupMatchStartGame` | 183 | Lancement du raid avec temps estimé |
| `groupMatchRaidSettings` | 170 | Réglages du raid choisis dans le menu |
| `RagfairOfferSold` | 85 | Une offre du flea est vendue |
| `groupMatchInviteSend` | 51 | Invitation de groupe envoyée |
| `userRoomStarted` | 38 | Salle de raid démarrée |
| `userMatchOver` | 36 | Fin de la partie côté matching |
| `RagfairNewRating` | 27 | Nouvelle réputation au flea |
| `groupMatchUserLeave` | 26 | Un joueur quitte le groupe |
| `groupMatchInviteAccept` | 22 | Invitation acceptée |
| `groupMatchWasRemoved` | 17 | Groupe dissous |
| `groupMatchLeaderChanged` | 7 | Chef de groupe modifié |
| `PopupMessage` | 4 | Fenêtre d'information du jeu |
| `CustomizationUpdateRequired` | 3 | Mise à jour de customisation requise |
| `groupMatchInviteCancel` / `Decline` / `Abort` | 4 / 1 / 1 | Annulations |

### 3.1 `groupMatchRaidReady` : profil et niveau
**Cette notification contient le niveau.**

```jsonc
{
  "type": "groupMatchRaidReady",
  "eventId": "<id>",
  "extendedProfile": {
    "_id": "<profileId>",   // sensible
    "aid": "<accountId>",   // sensible
    "Info": {
      "Nickname": "<pseudo>",       // sensible
      "Side": "Usec",               // ou "Bear"
      "Level": 44,                  // ← NIVEAU
      "MemberCategory": 1024,
      "SelectedMemberCategory": 1024,
      "GameVersion": "unheard_edition",  // édition du jeu
      "PrestigeLevel": 0,
      "TeamGameEditionExpBonus": 0.2,
      "SavageNickname": "<pseudo scav>", // sensible
      "SavageLockTime": 1795805541,      // timestamp Unix : prochain scav dispo
      "unlockedLocations": ["Interchange", "TarkovStreets", "bigmap", "factory4_day",
        "factory4_night", "Woods", "Shoreline", "RezervBase", "Lighthouse",
        "laboratory", "factory_event", "laboratory_event"],
      "Health": {
        "Hydration":   { "Current": 95.6, "Maximum": 100 },
        "Energy":      { "Current": 101.3, "Maximum": 110 },
        "Temperature": { "Current": 36.6, "Maximum": 40 },
        "BodyParts": { "Head": { "Health": { "Current": 35, "Maximum": 35 } }, "Chest": {}, "Stomach": {},
                       "LeftArm": {}, "RightArm": {}, "LeftLeg": {}, "RightLeg": {} },
        "UpdateTime": 1796575404,
        "Immortal": false
      }
    },
    "isLeader": true,
    "isReady": true,
    "PlayerVisualRepresentation": {
      "Customization": { "Head": "", "Body": "", "Feet": "", "Hands": "", "Voice": "", "DogTag": "" },
      "Equipment": { "Id": "<id>", "Items": [ { "_id": "…", "_tpl": "<id objet>", "parentId": "…", "slotId": "…", "upd": {} } ] },
      "Info": { }
    }
  }
}
```

Utilisations possibles dans le tracker :
- **Niveau** : afficher et mettre à jour le niveau automatiquement, et filtrer les quêtes par niveau requis.
- **Faction** : adapter les quêtes propres à Bear ou à Usec.
- **`unlockedLocations`** : savoir quelles cartes sont débloquées.
- **`Equipment.Items`** : liste des objets portés au lancement du raid, via `_tpl` (identifiant d'objet), `slotId` et `parentId`. Utile pour savoir quelle arme et quelle armure sont équipées.
- **`SavageLockTime`** : rappeler quand le prochain scav est disponible.

Attention : la même structure existe pour les autres membres du groupe. Il faut identifier **son propre profil** (`aid` égal à son compte) avant de lire le niveau, sinon on lit celui d'un coéquipier.

Les notifications `groupMatchInviteSend` (champ `members[]`) et `groupMatchInviteAccept` (profil à plat) transportent le même bloc `Info` pour les joueurs invités.

### 3.2 `new_message` : messages de marchands et du système

```jsonc
{
  "type": "new_message",
  "dialogId": "<id du marchand ou du dialogue>",
  "message": {
    "_id": "<id>",
    "uid": "<id de l'expéditeur>",
    "type": 10,                    // voir tableau ci-dessous
    "dt": 1765388910,              // timestamp Unix
    "text": "quest started",
    "templateId": "<questId> description",
    "hasRewards": false,
    "maxStorageTime": 604800,
    "items": { "stash": "<id>", "data": [ { "_tpl": "<id objet>", "upd": { "StackObjectsCount": 6400 } } ] },
    "systemData": { }
  }
}
```

Types de message observés (les noms des types 2, 4, 8 et 13 sont une interprétation, car le jeu ne les nomme pas dans les logs) :

| `type` | Occurrences | Signification | Détail |
|---:|---:|---|---|
| 10 | ~245 | **Quête commencée** | `templateId` = `<questId> description` |
| 12 | ~170 | **Quête terminée** avec récompenses | `templateId` = `<questId> successMessageText`, objets dans `items.data[]` |
| 11 | 4 | **Quête ratée** | |
| 4 | 87 | **Vente au flea** | `systemData` : `buyerNickname`, `soldItem`, `itemCount` |
| 8 | 2 | Retour d'assurance probable | `systemData` : `date`, `time`, `location` |
| 2 | 9 | Message de marchand avec lieu (assurance non récupérée, probable) | `systemData` : `date`, `time`, `location` |
| 13 | 6 | Message avec objets (cadeau, récompense) | `templateId` du type `<id> 0` |

Extraction de l'identifiant de quête : c'est le **premier mot de `templateId`** (celui avant l'espace). C'est ce que le tracker lit déjà pour mettre à jour la progression des quêtes.

La récompense d'une quête terminée est dans `items.data[]` :
- `_tpl` = identifiant de l'objet,
- `upd.StackObjectsCount` = quantité (par exemple des roubles),
- `upd.Repairable.Durability`, `upd.FireMode`, `upd.Resource.Value`… = état de l'objet.

Le tracker pourrait donc **afficher le gain réel par quête** : roubles et objets reçus.

### 3.3 `RagfairOfferSold` et `RagfairNewRating` : marché aux puces
```jsonc
{ "type": "RagfairOfferSold", "offerId": "<id>", "handbookId": "<id objet>", "count": 1 }
{ "type": "RagfairNewRating", "rating": 0.12, "isRatingGrowing": true }
```
- Ventes : 85 observées. Le message type 4 associé donne le **pseudo de l'acheteur** et l'objet vendu. Le prix ne figure pas dans le log, mais la récompense en roubles est dans `items.data[]` du message type 4.
- Réputation : suivre l'évolution de la note du flea.

### 3.4 `userConfirmed` et `userMatchOver` : raid trouvé et terminé
```jsonc
{
  "type": "userConfirmed",
  "profileid": "<profileId>",     // sensible
  "profileToken": "<token>",      // SENSIBLE : ne jamais stocker
  "status": "Busy",
  "ip": "<ip serveur>",           // sensible
  "port": 17016,
  "sid": "FR-SBG01G097_<id>_24.04.26_21-13-15",  // serveur et date du raid
  "version": "live",
  "location": "TarkovStreets",
  "raidMode": "Online",
  "mode": "deathmatch",
  "shortId": "V9PDKD",            // code court du raid
  "additional_info": []
}
```
Utile pour : carte du raid, **hébergeur du serveur** (le préfixe de `sid` semble désigner le datacenter, ici `FR-SBG…` ; interprétation non confirmée), code court du raid, mode de raid.

### 3.5 `groupMatchRaidSettings` : réglages du raid choisis
```jsonc
{
  "raidSettings": {
    "location": "TarkovStreets", "timeVariant": "PAST", "raidMode": "Online",
    "side": "Pmc", "transitionType": 1, "metabolismDisabled": false,
    "playersSpawnPlace": "SamePlace",
    "timeAndWeatherSettings": { "isRandomTime": false, "isRandomWeather": false,
      "cloudinessType": "Clear", "rainType": "NoRain", "fogType": "NoFog",
      "windType": "Light", "timeFlowType": "x1", "hourOfDay": -1 },
    "botSettings":   { "isScavWars": false, "botAmount": "AsOnline" },
    "wavesSettings": { "botAmount": "AsOnline", "botDifficulty": "AsOnline", "isBosses": true, "isTaggedAndCursed": false },
    "onlinePveRaidStates": { "bigmap": false, "Woods": false, "...": "..." }
  }
}
```
- `location` est l'identifiant technique de la carte (voir le tableau des identifiants au §7).
- `side` : `Pmc` ou `Savage` (raid en scav).
- `timeVariant` : `CURR` ou `PAST`, c'est la variante jour/nuit des cartes à deux horaires.
- `onlinePveRaidStates` : indique par carte si un raid PvE en ligne est en cours de matching.

### 3.6 Autres notifications
- `groupMatchStartGame` : `groupId` et `estimate` (temps d'attente estimé en secondes, 240 observé).
- `groupMatchRaidNotReady` : `aid` du joueur concerné.
- `groupMatchUserLeave` : `Nickname` et `aid` du joueur parti.
- `groupMatchInviteCancel` : `nickname` et `aid`.
- `PopupMessage` : image et identifiant du texte (message d'info du jeu).

---

## 4. `application` : cycle de vie du jeu

Messages les plus utiles, avec leur format réel :

| Message | Utilité |
|---|---|
| `Session mode: Pve` (ou `Regular`) | Mode actif de la session (déjà utilisé) |
| `Matching with group id: <id>` | Début d'un matching de groupe |
| `TRACE-NetworkGameCreate profileStatus: 'Profileid: <id>, Status: Busy, RaidMode: Online, Ip: <ip>, Port: <port>…'` | Création du raid et statut du profil |
| `LocationLoaded:<s> real:<s> diff:<s>` | Carte chargée (avec durée) |
| `GamePrepared`, `GameCreated`, `GamePooled`, `GameRunned`, `GameSpawn`, `GameSpawned`, `GameStarting`, `GameStarted`, `PlayerSpawnEvent` | **Étapes de chargement du raid**, utilisables pour mesurer le temps de chargement ou détecter l'entrée en raid |
| `MatchingCompleted:<s>` | Matching terminé, avec durée d'attente |
| `[Transit] \`<profileId>\` Count:<n>, EventPlayer:False` | Un joueur est en transit |
| `[Transit] Flag:Common, RaidId:<id>, Count:<n>, Locations:Sandbox ->` | **Transit d'une carte vers une autre** (carte de départ lue ici) |
| `Transit reconnect status:Busy raidMode:Online location:<carte>` | Reconnexion après transit |
| `scene preset path:maps/<carte>_preset.bundle` | **Carte réellement chargée** (permet de détecter la carte sans dépendre du matching) |
| `Network game matching aborted. ErrorCode:<n>` / `…cancelled.` / `…failed.` | Échec ou annulation du matching |
| `Reconnecting to the game failed…` | Échec de reconnexion |
| `SelectProfile` / `PrepareSelectedProfileLocally` / `CompleteSelectedProfile` | Sélection du profil au démarrage |
| `Game settings:`, `Graphics settings:`, `Sound settings:`, `Control settings:`, `PostFx settings:` suivis d'un JSON | Réglages du jeu (langue `fr`, FOV, etc.) |
| `Reason:Stuck\|PacketsQueue\|Lift\|Speed, Position:(x, y, z), … CurrentState:Idle\|Run\|Sprint…` | Corrections de position du joueur par le serveur. Contient des **coordonnées** de la position en raid, mais seulement lors d'un rollback de position |

Messages purement techniques à ignorer : `GC::…`, `Start loading dll BEClient…`, `Heap pre-allocation`, `driveType`, `NVIDIA Reflex`.

Le nombre de raids par session s'obtient en comptant `GameStarted` (262 occurrences sur le corpus) ; le nombre de matchings par `MatchingCompleted` (259).

---

## 5. `network-connection` : qualité réseau

```
Statistics (address: <ip>:<port>, rtt: 23, lose: 0, sent: 1520, received: 1498)
Enter to the 'Connected' state (address: <ip>:<port>, …)
Enter to the 'Disconnected' state (address: <ip>:<port>, reason: <n>)
Timeout: Messages timed out after not receiving any message for <n>ms
```

- `rtt` = **ping en ms**.
- `lose` = perte de paquets.
- `sent` / `received` = compteurs de paquets.
- États `Connecting`, `Connected`, `Disconnected` : le début et la fin de la connexion au serveur de raid donnent la **durée réelle du raid**.
- `Timeout` signale une coupure réseau pendant le raid : 10 observées sur le corpus, c'est un indicateur de souci de connexion.

---

## 6. `backend` : appels HTTP

Le log contient uniquement :
```
---> Request HTTPS, id [12]: URL: https://gw-pve.escapefromtarkov.com/client/<route>.
<--- Response HTTPS, id [12]: URL: …/client/<route>, DownloadSeconds: 0.132, ParseSeconds: 0.016, SumSeconds: 0.148,
```
**Les corps de requête et de réponse ne sont pas journalisés.** Le niveau, l'XP ou l'inventaire ne s'y trouvent donc pas.

En revanche, la liste des routes appelées trahit l'activité du joueur :

| Route | Appels | Ce que ça indique |
|---|---:|---|
| `/client/game/profile/items/moving` | ~12 000 | Déplacements d'objets dans l'inventaire (activité de tri/loot) |
| `/client/repeatalbeQuests/activityPeriods` | ~8 500 | Période d'activité des quêtes répétables |
| `/client/game/keepalive` | ~8 000 | Maintien de session |
| `/client/ragfair/find` | ~3 700 | **Recherches sur le flea** |
| `/client/trading/api/getTraderAssort/<traderId>` | ~13 000 au total | **Consultation des stocks de marchands** (identifiant du marchand dans l'URL) |
| `/client/profile/status` | ~2 500 | Statut du profil |
| `/client/match/group/current` | ~1 300 | Groupe de matching courant |
| `/client/hideout/areas`, `/client/hideout/production/recipes`, `/client/hideout/settings` | ~490 chacune | Ouverture de la planque |
| `/client/quest/list` | 533 | Rechargement de la liste des quêtes |
| `/client/achievement/statistic` | 535 | Ouverture des succès |

Ces routes ne permettent que de **détecter une activité**. Il n'y a aucune donnée de contenu.

---

## 7. Références utiles

### Identifiants techniques des cartes (champ `location`)
| Identifiant | Carte |
|---|---|
| `bigmap` | Customs |
| `factory4_day` / `factory4_night` | Factory (jour / nuit) |
| `Woods` | Woods |
| `Shoreline` | Shoreline |
| `Interchange` | Interchange |
| `RezervBase` | Reserve |
| `Lighthouse` | Lighthouse |
| `TarkovStreets` | Streets of Tarkov |
| `laboratory` | The Lab |
| `Sandbox` / `Sandbox_high` / `Sandbox_start` | Ground Zero (selon niveau) |
| `factory_event`, `laboratory_event` | Variantes d'événement |
| `Labyrinth`, `Icebreaker`, `Lighthouse2`, `Private Area` | Présents dans `onlinePveRaidStates` : pas encore ouverts à ce niveau |

### Identifiants de marchands (`uid` / `dialogId`)
Valeurs observées, à croiser avec les données de marchands déjà chargées par le tracker :
`54cb50c76803fa8b248b4571` (Prapor), `54cb57776803fa99248b456e` (Thérapeute), `58330581ace78e27b8b10cee` (Skier), `5935c25fb3acc3127c3d8cd9` (Peacekeeper), `5a7c2eca46aef81a7ca2145d` (Mécanicien), `5ac3b934156ae10c4430e83c` (Ragman, aussi utilisé pour les messages du flea), `5c0647fdd443bc2504c2d371` (Jaeger), `6617beeaa9cfa777ca915b7c` (Ref).
Cette correspondance vient de ma connaissance du jeu et **n'est pas écrite dans les logs** : à vérifier.

---

## 8. Précautions : données sensibles dans les logs

Les logs contiennent des données personnelles qu'il ne faut **jamais stocker, committer ni publier** (le dépôt GitHub est public, avec une page de démo) :

- `profileToken` (token de session) : le plus sensible.
- `Nickname`, `SavageNickname`, `_id`, `aid`, `profileid` : identité du compte.
- `ip` et `port` du serveur de raid.
- Pseudos des autres joueurs (`buyerNickname`, membres de groupe).
- Les chemins d'installation et les réglages du jeu.

Recommandation : ne conserver que les champs utiles (niveau, faction, quêtes, objets, cartes) et ne rien envoyer en dehors de la machine.

## 9. Limites constatées

- Le niveau n'est connu qu'au moment du **matching d'un raid** (`GroupMatchRaidReady`), pas à l'ouverture du jeu.
- Les logs ne contiennent **ni XP, ni compétences, ni argent, ni stash, ni statistiques de raid** (kills, survie, dégâts).
- Le résultat d'un raid (survécu, mort, disparu) **n'est pas écrit explicitement** dans les fichiers analysés. `userMatchOver` signale seulement que le matching est terminé.
- Les quêtes terminées avant l'activation du suivi, ou pendant que l'appli est fermée, doivent être relues depuis les sessions précédentes : les logs sont conservés (281 dossiers dans ce corpus).
- Le format peut changer avec les patchs du jeu : il faut tester après chaque mise à jour.

## 10. Idées de fonctionnalités pour le tracker

1. **Niveau automatique** : lu dans `GroupMatchRaidReady`, uniquement pour le propre `aid` du joueur.
2. **Faction et édition** dans le profil du tracker.
3. **Gain par quête** : roubles et objets reçus (type 12).
4. **Journal des ventes flea** : objet, quantité, gain, plus la courbe de réputation.
5. **Historique des raids** : carte, heure, durée (de `GameStarted` à la déconnexion), mode, transits.
6. **Détection de carte plus fiable** : `scene preset path` et `LocationLoaded`.
7. **Qualité réseau** : ping moyen, pertes et timeouts par raid, par datacenter.
8. **Rappel du scav** : à partir de `SavageLockTime`.
9. **Équipement de départ** : arme et armure portées à l'entrée du raid.
10. **Cartes débloquées** : `unlockedLocations`, pour masquer les cartes inaccessibles dans le tracker.
