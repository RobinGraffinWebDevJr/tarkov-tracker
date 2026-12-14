# Checklist de test sous Windows

Ce que seul un test sur ta machine Windows (avec le jeu) peut confirmer. Chaque bloc dit quoi faire,
ce qu'on doit voir, et quel ticket PaiR fermer si c'est bon. Durée totale : environ 30 minutes, dont
un raid.

**Avant de commencer** : installe la version à tester (build de la branche ou release), lance
l'appli une fois, puis note la version affichée en bas de la barre latérale.

Si un point échoue, note le message affiché (une bannière jaune ou la ligne « Logs : … ») et le
numéro du point : c'est ce qu'il faut pour corriger.

---

## A. Scan et lecture des noms (OCR) : `pair-derl`

1. Onglet **Scan inventaire** → **Démarrer le scan**, puis fais défiler ton inventaire dans le jeu.
   Arrête le scan.
2. Clique **Analyser le dernier scan**.
   - ✅ La progression avance, puis les objets reconnus s'affichent.
   - ✅ Un message du type « N cases lues sur M » est acceptable : les lectures partielles sont
     gardées.
   - ❌ L'analyse reste bloquée sans fin, ou le bouton reste sur « Analyse en cours… » après une
     erreur.
3. Pendant l'analyse, change d'onglet puis reviens (ou regarde « Scan inventaire » dans le menu).
   - ✅ Le menu affiche « analyse en cours… » et l'analyse continue.
4. Désactive la langue d'OCR française dans Windows (Paramètres → Heure et langue) _seulement si tu
   veux tester le repli_ : l'appli doit alors lire avec la langue du profil, ou dire clairement que
   la lecture est impossible.

**Ferme `pair-derl`** si 2 et 3 sont ✅.

## B. Suivi automatique par les logs : `pair-j9hu`

1. Onglet **Journal de jeu** → panneau « Suivi automatique » → **Activer…** → lis l'avertissement →
   **J'ai compris, activer**.
2. **Choisir le dossier du jeu…** et choisis le dossier d'installation (ou son dossier `Logs`).
   - ✅ La ligne « Logs : … » affiche le chemin et une session `AAAA.MM.JJ_…`.
   - ❌ « à choisir » reste affiché, ou un message d'erreur : note-le.
3. Clique **Rattraper l'historique**.
   - ✅ Un message donne un nombre d'événements et de sessions, sans erreur.

**Ferme `pair-j9hu`** si 2 et 3 sont ✅.

## C. Données tirées des logs (après B) : `pair-xu71.1` à `pair-xu71.6`, puis `pair-xu71`

Dans l'onglet **Journal de jeu**, après le rattrapage :

| Ticket                   | Où regarder                                                                                    | ✅ attendu                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `xu71.1` Profil          | Cartes « Niveau », « Faction · édition », « Prochain scav » ; barre latérale (niveau, faction) | Ton niveau et ta faction réels (pas ceux d'un coéquipier) ; la date « lu le … » est récente                 |
| `xu71.2` Gains de quêtes | Section **Gains de quêtes**                                                                    | Les quêtes terminées montrent les roubles et objets réellement reçus                                        |
| `xu71.3` Ventes flea     | Section **Marché aux puces**                                                                   | Tes ventes (objet, quantité, gain, date), total, courbe de réputation ; aucun pseudo d'acheteur             |
| `xu71.4` Raids           | Section **Raids**                                                                              | Une ligne par raid : carte, PMC/scav, heure, durée, temps de recherche et de chargement                     |
| `xu71.5` Diagnostic      | Carte « Réseau en direct » pendant un raid ; section **Problèmes** après                       | Ping et pertes qui bougent en quelques secondes ; coupures et échecs listés en français ; aucune IP visible |
| `xu71.6` Équipement      | Ligne d'un raid                                                                                | Arme et armure de départ avec leur nom                                                                      |

Le point `xu71.5` et le suivi en direct demandent **un vrai raid** (voir D).

**Fermer chaque sous-ticket** dont la ligne est ✅. **Ferme `pair-xu71` (epic)** quand les six le
sont.

Contrôle de confidentialité à faire une fois : ouvre
`%APPDATA%\<nom de l'appli>\logdata-regular.json` (ou `-pve`) et vérifie qu'on n'y trouve ni
pseudo, ni identifiant de compte en clair, ni adresse IP.

## D. Carte en raid : `pair-blzu` (étape 1)

Suivi automatique activé, case « ouvrir la carte au lancement d'un raid » cochée.

1. Lance un raid **PMC** avec recherche de partie.
   - ✅ Au chargement du raid, l'appli passe sur **Maps** avec la bonne carte, le bandeau
     « Raid en cours : … » et l'affichage épuré (barre latérale réduite, boutons plus gros).
   - ✅ Les extracts PMC et co-op sont mis en avant, les extracts scav atténués.
   - ✅ Le mode (PvP ou PvE) de l'appli suit celui du raid.
2. À la fin du raid, le bandeau disparaît et l'affichage revient à la normale.
3. Lance ensuite un raid **scav** (sans recherche de partie classique).
   - ✅ La carte s'ouvre aussi (correctif du 2026-12-06).

**Ferme `pair-blzu`** si 1 à 3 sont ✅, **et laisse ouverte l'étape 2** (position du joueur par les
captures d'écran) : c'est une décision à part, à noter dans le ticket.

## E. Raccourci prix : `pair-kml5`

1. Onglet **Prix** → case **Raccourci actif**, touche F7 (ou une autre).
2. Jeu en fenêtré sans bordure, survole un objet dans l'inventaire (infobulle visible), appuie sur la
   touche.
   - ✅ Une fenêtre s'affiche par-dessus le jeu sans lui prendre le focus : nom de l'objet, prix flea,
     prix par case, meilleur marchand, besoin quête/planque/histoire.
   - ❌ Mauvais objet ou rien de lu : c'est le recalage de la zone de lecture. Clique **Ouvrir le
     dossier des captures** et garde 3 ou 4 captures représentatives (planque, raid) : elles servent
     à régler la zone.
3. Refais l'essai dans un raid, et avec une résolution différente si tu en as une.

**Ferme `pair-kml5`** seulement si les objets sont reconnus de façon fiable. Sinon, joins les
captures au ticket : le travail restant est le recalage.

---

## Compte rendu rapide à renvoyer

Pour chaque lettre : ✅ ou ❌, la version de l'appli, et le message d'erreur s'il y en a un.

## Route depuis le spawn et plein écran : `pair-4wxj`, `pair-yqwa`

1. Lance un raid PMC (suivi automatique activé) : la carte s'ouvre avec les points de spawn.
2. Clique sur le tien.
   - ✅ Le tracé part de ton spawn et suit tes quêtes en cours jusqu'à une sortie.
3. Lance un second raid sur la même carte.
   - ✅ Les points de spawn réapparaissent, l'ancien tracé a disparu.
4. **Plein écran** → **Masquer le panneau**.
   - ✅ La carte prend toute la largeur ; **Afficher le panneau** le ramène.

**Ferme `pair-4wxj`** si 1 à 3 sont ✅, et `pair-yqwa` si 4 l'est.

## Position par capture d'écran : `pair-efdm`

- [ ] En raid, appuyer sur la touche de capture, puis copier **le nom exact** du fichier créé dans
      `Documents\Escape From Tarkov\Screenshots` (c'est la première chose à vérifier).
- [ ] Activer « Position par capture » sur la page Maps et choisir ce dossier.
- [ ] Nouvelle capture : le point apparaît au bon endroit, la flèche dans la direction du regard.
- [ ] Tourner d'un quart de tour, refaire une capture : la flèche tourne dans le bon sens.
- [ ] Le tracé part de la position ; cliquer un autre spawn reprend la main.
- [ ] Essayer sur une carte tournée (Douanes, Usine) et sur une carte à étages.
- [ ] Fin de raid avec le suivi des logs : le point disparaît.

## Outils de raid : `pair-ablb`

- [ ] Capture à l'étage (dortoirs de Douanes) et en sous-sol : le bon niveau s'affiche.
- [ ] Les trois extracts les plus proches sont plausibles.
- [ ] Suivi des logs : au début d'un raid PMC, le minuteur démarre ; comparer avec le chrono du jeu.
- [ ] Les bips s'entendent avec le jeu au premier plan (10 et 5 minutes).
- [ ] Après un raid PMC, le délai du scav affiché correspond à celui du menu du jeu.
- [ ] Le bilan du journal compte le raid avec une durée plausible.
