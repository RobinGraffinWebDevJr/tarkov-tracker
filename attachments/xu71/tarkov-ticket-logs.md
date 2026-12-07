**Titre :** Exploiter plus de données des logs du jeu (niveau, faction, flea, transits, réseau…)

## Contexte
Le suivi automatique lit déjà les quêtes, le mode de session et la carte du raid depuis `Logs/`. Une analyse en lecture seule de 163 sessions montre que les logs contiennent beaucoup d'autres données exploitables. Référence détaillée : `tarkov-logs-reference.md` (à joindre au ticket).

## Données disponibles et pas encore exploitées
- [ ] **Niveau du personnage** : `GroupMatchRaidReady` → `extendedProfile.Info.Level` (uniquement pour son propre `aid`, connu au matching d'un raid)
- [ ] **Faction** (`Info.Side`), **édition** (`GameVersion`), **prestige** (`PrestigeLevel`)
- [ ] **Cartes débloquées** : `Info.unlockedLocations`
- [ ] **Prochain scav** : `Info.SavageLockTime`
- [ ] **Équipement de départ du raid** : `PlayerVisualRepresentation.Equipment.Items`
- [ ] **Récompenses réelles des quêtes** : message type 12 → `items.data[]` (roubles, objets)
- [ ] **Ventes au flea** : `RagfairOfferSold` + message type 4 (objet, quantité, gain), et réputation (`RagfairNewRating`)
- [ ] **Transits entre cartes** : `application` → `[Transit] … Locations: A ->`
- [ ] **Historique des raids** : carte (`scene preset path`, `LocationLoaded`), durée de matching/chargement, étapes `GameStarted`…
- [ ] **Qualité réseau par raid** : `network-connection` → `rtt`, `lose`, timeouts

## Limites constatées
- Pas d'XP, de compétences, d'argent, de stash ni de stats de raid dans les logs.
- Le résultat d'un raid (survécu/mort) n'est pas écrit explicitement.
- Les corps des appels `backend` ne sont pas journalisés (URLs et durées seulement).

## Précautions
Les logs contiennent des données sensibles (`profileToken`, pseudos, `aid`, IP des serveurs). Ne stocker que les champs utiles, ne rien committer ni envoyer hors de la machine, et ne pas joindre de logs bruts au ticket.
