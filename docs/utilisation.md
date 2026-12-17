# Guide d'utilisation

Ce guide suit les onglets de l'appli. Toutes les données de jeu viennent de tarkov.dev et sont
mises en cache sur ton disque.

## Mode de jeu : PvP ou PvE

Chaque onglet a son sélecteur **PvP / PvE**. La progression (planque, quêtes, histoire) est
enregistrée séparément pour chaque mode.

## Apparence : thèmes et illustrations

Le menu **« Thème »**, en bas de la barre latérale, change l'allure de toute l'appli (pas les
données) : **Cyberpunk** (par défaut), **Raid Terminal**, **Dossier Prapor**, **HUD nocturne**,
**Affiche** et **Classique** (le look d'origine). Le choix est retenu d'une session à l'autre et
s'applique aussi à la fenêtre du raccourci prix.

## Marché

### Courbe de la semaine et mes ventes

Dans le Marché, un **clic sur un objet** ouvre sa fiche dans une fenêtre : d'abord le **conseil**
(bon moment pour vendre, mieux vaut attendre, ou prix dans la moyenne), puis le prix actuel, les
repères de la semaine et la courbe sur 7 jours. Le conseil change quand le prix du moment s'écarte
d'au moins 5 % du prix habituel de la semaine. Échap ou un clic à côté ferme la fenêtre.

La vue **« Mes ventes »** suit ce que tu veux vendre : objet, quantité et ton prix à l'unité.
**Attends** tant que le marché est sous ton prix, **Vends** dès qu'il l'atteint. Une notification
arrive à chaque changement, tant que l'appli est ouverte. Un objet aussi demandé par une quête, la
planque ou l'histoire est signalé. La liste est saisie à la main (l'appli ne lit pas tes ventes dans
le jeu) et séparée entre PvP et PvE.

## Planque

Liste, module par module, ce qu'il te manque pour monter la planque, avec le coût estimé au prix
moyen du marché aux puces. Renseigne le niveau de tes modules et l'inventaire de ce que tu as déjà.

Chaque zone affiche son icône. Sous chaque zone, ses **prérequis** : les autres zones (✓ si ton
niveau suffit, ✗ sinon), les niveaux de marchand et les compétences (ces deux-là ne sont pas lisibles
dans le jeu, ils s'affichent sans coche). Les objets à **trouver en raid** sont comptés à part : ils
ne s'achètent pas et ne sont pas dans le coût estimé.

## Quêtes

- Filtre par marchand, par statut, et option Kappa.
- En haut, l'avancement **Kappa** (et Lightkeeper quand les données de tarkov.dev le précisent).
- **Liste** ou **Arbre** : l'arbre place chaque quête sous celle qu'il faut faire juste avant.
- Chaque quête montre ce qu'elle demande **avant** et ce qu'elle **débloque** ; un clic y mène.
- La **recherche** trouve une quête par son nom, quel que soit son statut, sans tenir compte des
  accents.
- Chaque quête affiche ses objectifs et, sous **« À prévoir »**, les prérequis que le jeu n'indique
  pas toujours : clé, arme imposée, module d'arme, tenue exigée, distance, zone à toucher, heure du
  raid.
- Sous **« Récompenses »** : l'expérience, les objets, la réputation, les compétences et ce que la
  quête débloque (objets chez un marchand, recettes, accès à un marchand).
- Passe une quête en **« en cours »** pour qu'elle apparaisse sur les cartes et dans « À garder ».
- Quand une quête a des images de lieux, une galerie s'affiche (voir plus bas).

### Images de lieux

Les images du wiki sont protégées : elles ne sont pas livrées avec l'appli. Pour les quêtes
concernées, enregistre toi-même les images dans
`Documents/Tarkov Tracker/images-quetes/<quête>/` sous les noms indiqués dans la galerie ; elles
s'affichent ensuite dans l'onglet Quêtes.

## Maps

- Choisis une carte : extracts PMC, Scav et co-op, transits, boss. **À l'ouverture, seuls les
  extracts sont cochés** : coche toi-même les transits, les quêtes ou l'histoire. Ouverte depuis une
  quête ou un lieu d'histoire, la carte affiche d'office ce calque.
- **Quêtes sur cette map** : les quêtes « en cours » y sont affichées. Tu peux ajouter d'autres
  quêtes que tu comptes faire, elles sont mémorisées par mode de jeu.
- **Histoire** : les lieux des chapitres pas encore faits, placés sur la carte (position mesurée).
- **Vue détaillée** : sur Customs, Usine, Réserve, Littoral, Forêt, Échangeur et Point zéro, la carte
  s'affiche en vue de dessus réaliste (rez-de-chaussée, tuiles tarkov.dev). Le bouton **Vue schéma**
  revient au plan dessiné, qui montre les limites et les zones dangereuses. Rues, Phare et Terminal
  n'ont que le schéma.
- Molette pour zoomer, glisser pour déplacer, double-clic pour recentrer, bouton **Plein écran**.
  En plein écran, **Masquer le panneau** replie la colonne de droite (le choix est gardé).
- Cliquer un repère de quête met en évidence tout l'objectif.
- Certains lieux d'histoire ont un repère **approximatif** (cercle en pointillés) : il montre une
  zone estimée, pas l'emplacement exact.

### Ta position par capture d'écran

Active « Position par capture » dans la barre de la page Maps et choisis le dossier des captures du
jeu (en général `Documents\Escape From Tarkov\Screenshots`). En raid, appuie sur ta **touche de
capture d'écran** : la carte montre où tu es et dans quelle direction tu regardais, et le tracé part
de là.

- La position ne bouge qu'à chaque nouvelle capture, ce n'est pas un suivi en direct.
- La capture ne dit pas sur quelle carte tu es : ouvre la bonne (le suivi par les logs le fait pour
  toi).
- Seul le **nom** du fichier est lu. L'appli n'ouvre, ne modifie et ne supprime aucune capture.
- Option désactivée par défaut, **pas encore essayée en jeu**.

### Extracts les plus proches et étage

Dès qu'un départ est connu (capture ou spawn choisi), le panneau liste les **trois extracts les plus
proches**, entourés en blanc sur la carte. La distance est à vol d'oiseau, sans les murs ; avec les
extracts PMC cochés, les sorties Scav ne sont pas proposées. Vérifie en raid que la sortie est
ouverte pour toi.

Sur les cartes à étages, le menu **Niveau** montre un étage (le rez-de-chaussée reste en fond). Une
capture choisit l'étage d'après ta hauteur ; tu peux ensuite en changer. Les hauteurs viennent de la
carte interactive de tarkov.dev. Un étage sans plan reste affiché au rez-de-chaussée (Réserve n'a que les bunkers). La vue
détaillée n'existe qu'au rez-de-chaussée.

### Minuteurs

Dans la barre latérale : le **temps restant du raid** et le **délai du scav**.

- Avec le suivi par les logs, le raid démarre tout seul d'après la durée de la carte, et le délai du
  scav est lu dans ton profil (au lancement d'un raid PMC).
- Sinon, ouvre **Minuteurs** et lance-les à la main.
- Un bip à 10 et 5 minutes de la fin, et quand le scav est prêt ; la case « Alerte sonore » le
  coupe.
- En raid scav, tu arrives en cours de partie : le temps restant n'est pas connu.
- C'est une **estimation** : le chrono du jeu fait foi.

### Mode raid

Quand le suivi par les logs est activé (voir plus bas) et qu'un raid se charge, la carte de la map
s'ouvre toute seule : extracts PMC et co-op en avant, extracts Scav atténués (le camp n'apparaît pas
dans les logs), points de spawn affichés : un clic sur le tien trace la route (voir « Tracé depuis
ton spawn »). Le bandeau « Raid en cours » se ferme avec le bouton ou à la fin
du raid.

## Loot

Deux vues, au choix en haut de la page.

- **Où trouver un objet** : cherche un objet par son nom (sans recherche, les 40 plus précieux sont
  listés). Pour chaque carte : le nombre de points où il **peut** apparaître, et ce qu'il faut pour y
  accéder : « accès libre », ou « derrière une porte à clé » avec le nom de la clé (signalée si c'est
  une clé marquée). Le bouton **Voir les points sur la carte** ouvre la carte, points libres en
  jaune et points derrière une clé en rouge. Les chances d'apparition ne sont pas publiées : la page
  dit « peut apparaître », jamais « fréquence ».
- **Clés** : les clés marquées d'abord, ou toutes les clés, par carte ou par nom. Chaque clé montre
  son prix moyen au marché, sa rareté estimée (une clé marquée est toujours très rare), le nombre de
  portes ou de conteneurs qu'elle ouvre, et le loot possible à proximité. Le bouton **Voir
  l'emplacement sur la carte** repère ses portes. La case **Je l'ai** note les clés que tu possèdes
  (par mode PvP/PvE) : le tracé du raid en tient compte.

« Derrière une clé » et le loot proche d'une porte sont des **estimations** : un point est retenu
s'il est à moins de 6 m d'une porte (±4 m de hauteur), ce qui ne garantit pas qu'il soit dans la pièce.

## Parcours

Choisis les quêtes à faire (celles « en cours » dans l'onglet Quêtes, plus celles que tu ajoutes
ici) : l'appli les regroupe en **raids**. Les objectifs restants sont rangés par map, puis les maps
reliées par un **transit** sont enchaînées dans le même raid, pour en faire le moins possible.

- Le résumé compare le nombre de raids obtenu à celui qu'il faudrait en faisant une map par raid.
- Chaque étape donne les objectifs, les prérequis (clés, tenue, heure du raid) et l'arrivée par le
  transit ; « Voir la carte » ouvre la map concernée **avec le tracé du raid** (voir ci-dessous).
- Les objectifs sans map précise sont listés à part : ils se font dans n'importe quel raid.
- Les quêtes terminées et les objectifs facultatifs ne comptent pas. Une quête verrouillée est
  signalée.

### Tracé sur la carte

« Voir la carte » dessine sur la map un **chemin en pointillés** qui enchaîne les objectifs de la
quête, numérotés dans l'ordre, jusqu'au **transit vers la map suivante** du raid (ou, à défaut,
l'extract le plus proche). Le calque « Tracé du raid » se coche ou se décoche dans les filtres de
la carte, et le panneau de droite liste les étapes avec la longueur estimée.

- Une étape près d'une **porte à clé** est signalée (pastille orange) ; si la clé est **marquée**,
  elle est en doré, avec le nom de la clé.
- Le chemin est une **estimation** (on part de l'objectif le plus éloigné de la sortie, puis on va
  au plus proche) : le jeu ne publie pas d'itinéraire. Les lignes sont droites, sans les murs ni les
  étages.
- Seuls les objectifs qui ont une position connue sont tracés ; les autres restent dans la liste.

### Tracé depuis ton spawn

Dans Maps, coche **Mon spawn** puis clique à l'endroit où tu apparais : le clic est ramené sur le
point de spawn PMC le plus proche (40 m au plus), et le tracé part de là pour enchaîner les quêtes
affichées jusqu'à la sortie. **Changer de spawn** permet de recommencer.

- Un objectif qui **exige une clé** que tu n'as pas cochée sort du tracé et s'affiche à part.
- Une porte à clé seulement **proche** d'un objectif est signalée sans le retirer (estimation).
- La sortie proposée est la plus proche du dernier objectif : le tracker ne sait pas si elle est
  ouverte pour ton spawn ni si elle est payante, vérifie en raid.

Le parcours est une suggestion : il suit les transits des données publiques et ne tient pas compte
de ton équipement ni de l'ordre idéal dans chaque map.

## Histoire

Les 10 chapitres de l'histoire : nom officiel français, maps concernées et lien « Voir sur le
wiki » vers la page de chaque chapitre (le détail des étapes et des choix s'y lit, pas dans
l'appli). Coche un chapitre quand tu l'as terminé en jeu : la progression est un simple fait / pas
fait par chapitre. Les lieux repérés d'un chapitre (positions mesurées) se voient sur les cartes
tant que le chapitre n'est pas coché.

## À garder

Les objets à ne pas vendre, regroupés par objet avec le nombre nécessaire. Choisis les sources
(quêtes, planque) et leur étendue. « FIR » signale un objet à trouver en raid.

## Prix : raccourci en jeu

1. Mets le jeu en **fenêtré sans bordure** (le plein écran exclusif ne se capture pas).
2. Survole un objet jusqu'à voir son infobulle.
3. Appuie sur la touche choisie (**F7** par défaut, modifiable dans l'onglet Prix).
4. Les prix (marché, meilleur marchand, par case) s'affichent quelques secondes à côté de la souris.

L'appli ne fait que **lire l'écran** autour de la souris, puis reconnaît le texte (OCR, français).
Rien n'est envoyé au jeu. Les captures sont gardées dans `Documents/Tarkov Tracker/prix` pour aider
à améliorer la reconnaissance.

## Prix : alertes

Dans l'onglet **Prix**, la section « Alertes de prix » surveille un objet du marché aux puces :

1. Cherche l'objet par son nom (seuls les objets vendus au marché sont proposés).
2. Indique un **prix visé** (une valeur à 10 % sous le prix courant est proposée) et/ou une
   **baisse en %** par rapport à son plus haut récent.
3. Ajoute l'alerte : une **notification** du système arrive quand la condition est remplie.

Une alerte ne se déclenche qu'une fois ; elle est réarmée quand le prix remonte. Les prix sont ceux
de tarkov.dev, mis à jour toutes les quelques minutes : l'alerte n'est donc pas instantanée. Les
alertes sont gardées par mode (PvP ou PvE) et **rien n'est vérifié tant qu'il n'y a pas d'alerte**.

## Compétences

L'onglet **Compétences** explique le système de compétences du jeu, sans rien lire du jeu :

- **Compétences** : les 35 compétences par catégorie (physiques dont le métabolisme, combat,
  pratiques, mentales), avec leur nom officiel français et un lien « Voir sur le wiki » vers la
  page de chacune (effets et façon de la monter y sont décrits).
- **Maîtrise d'armes** : l'EXP à atteindre pour les niveaux de maîtrise 2 et 3 de chaque arme, avec
  recherche par nom.
- **Progression** : calculateur de points entre deux niveaux (niveau Élite = 51) et vitesse de
  progression dans un raid.

Les noms et seuils viennent de tarkov.dev et du jeu ; ils peuvent changer avec les mises à jour.

## Classes des objets

| Repère    | Signification                                                                                                         |
| --------- | --------------------------------------------------------------------------------------------------------------------- |
| Cl. 1 à 6 | Classe de protection des gilets, casques et armures.                                                                  |
| P1 à P6   | Palier de pénétration d'une munition : P4 traverse jusqu'à la classe 4. Le survol donne la pénétration et les dégâts. |

Les classes 5 et 6 sont en orange et en rouge pour ressortir.

## Journal de jeu et suivi automatique par les logs (expérimental)

Désactivé par défaut. Il lit les **fichiers de logs que le jeu écrit lui-même**, en lecture seule,
pour mettre à jour tes quêtes (commencée, terminée, ratée) et ouvrir la carte au chargement d'un
raid.

1. Onglet **Quêtes** → panneau du suivi → active-le et lis l'avertissement.
2. Clique **Choisir le dossier du jeu…** et désigne le dossier d'installation (ou son dossier
   `Logs`). L'appli ne cherche pas le jeu toute seule.
3. Lance un raid : le panneau affiche le mode, la map et le dernier événement lu.

Les logs ne disent pas où tu es : la position vient des captures d'écran (voir Maps).

Dans **Raids**, un bilan compte les raids et le temps passé par carte (200 derniers raids gardés) ;
un clic sur une carte ne liste que les siens.

## Nouveautés

L'onglet **Nouveautés** (groupe Terrain) a deux vues. **Du tracker** : l'historique des versions de l'appli, en français, avec la version installée repérée. **Du jeu** : reprend le changelog du jeu depuis le wiki Escape
from Tarkov : pour chaque version, les **gros ajouts** (quêtes, cartes, planque, événements…), les
autres changements et les correctifs repliés. Le texte est en anglais, tel qu'écrit sur le wiki, avec
un lien vers la source et un lien vers les notes de patch officielles en français. L'appli vérifie au lancement puis toutes les 3 heures ; un repère
« nouveau » apparaît dans le menu quand un build plus récent que le dernier vu est publié, jusqu'à
« Tout marquer comme lu ». Hors ligne, la dernière version connue reste affichée.

**Traduction en français (facultative)** : dans la vue « Du jeu », colle une clé d'API DeepL (compte
gratuit : 500 000 caractères par mois, très au-dessus du besoin). Le changelog est alors traduit une
fois par texte puis gardé en cache ; le bouton « Original » rend l'anglais. Sans clé, rien ne change.

## Scan inventaire

Fonction en préparation : elle capture la fenêtre du jeu et enregistre les images qui changent dans
`Documents/Tarkov Tracker/scans`, pour calibrer la reconnaissance de l'inventaire. Elle ne modifie
pas ta progression.

## Premier lancement et aide

Au premier lancement, l'appli demande ton mode de jeu, ton niveau et ta faction, propose de reprendre
ta progression, puis présente les écrans avec des exemples. « Passer » ferme le tout. L'onglet
**Aide** affiche ce guide et permet de **revoir le tuto**.

Un **« ? » en surbrillance** accompagne chaque écran et les fonctions moins visibles (position par
capture, minuteurs, arbre des quêtes). Un clic l'explique et la surbrillance disparaît. L'onglet
**Aide** montre ce qu'il te reste à découvrir, et peut tout remettre en surbrillance.

## Importer depuis TarkovTracker.org

En bas du menu, « Mes données » puis « Importer depuis TarkovTracker.org ».

1. Sur [tarkovtracker.org](https://tarkovtracker.org), dans les réglages, crée un jeton d'API avec la
   **lecture de la progression**. Son préfixe (`PVP_` ou `PVE_`) dit quel mode il lit.
2. Colle-le dans l'appli et clique sur « Importer ». Il sert une fois et n'est pas enregistré.

Sont repris : quêtes terminées, niveaux de planque, niveau et faction. Rien de ce qui est déjà coché
n'est décoché. Les quêtes « en cours » ne sont pas reprises : le site n'indique pas lesquelles tu as
acceptées.

## Sauvegarder et restaurer tes données

Tout est en bas du menu, sous « Mes données ».

- **Exporter mes données** écrit un fichier JSON : progression PvP et PvE, listes, ventes, alertes,
  journal de jeu. Ni clé, ni jeton, ni chemin de dossier.
- **Importer un fichier exporté** montre d'abord ce que contient le fichier (niveau, faction, quêtes,
  planque) et ce qui changerait. Tu choisis les modes à remplacer. Un mode où tu perdrais quelque
  chose n'est pas coché d'office. Les favoris du marché, communs aux deux modes, sont réunis.
- Avant de remplacer, l'appli enregistre ta progression actuelle dans son dossier `backups`.
  Réimporter ce fichier annule l'import.

## Signaler un bug

En bas du menu, « Signaler un bug » ouvre une nouvelle issue sur GitHub (compte GitHub nécessaire),
avec la version de l'appli et ton système. GitHub t'envoie un e-mail quand elle est traitée. Tu peux
aussi noter son numéro dans « Mes signalements » : l'appli t'indique au lancement si elle est résolue.

## Ce qui se met à jour tout seul, et ce qui vieillit

Les données de l'appli n'ont pas toutes la même fraîcheur :

- **Dynamique en ligne** : prix, quêtes, cartes, loot et clés viennent de tarkov.dev et se
  renouvellent seuls (de 15 minutes à quelques jours selon la donnée). Hors ligne, l'appli montre sa
  dernière copie.
- **Statique** : les compétences, les chapitres et lieux de l'histoire, les classes d'armure et la
  pose des cartes sont écrits dans l'appli. Ils peuvent prendre du retard après un patch, et un
  bandeau le signale sur Compétences et Histoire.
- **Lue sur ton PC** : tes quêtes, raids et ventes ne sont lus dans les logs du jeu que si tu actives
  le suivi automatique.
- **Saisie par toi** : ta progression, tes alertes et tes réglages restent sur ton disque.

Le tableau complet, fonction par fonction, est
[ici](https://github.com/RobinGraffinWebDevJr/tarkov-tracker/blob/main/docs/statique-dynamique.md).

## Sources et crédits

Escape from Tarkov et ses contenus appartiennent à Battlestate Games. Ce projet n'est ni affilié ni
approuvé par Battlestate Games.

- Données de jeu, icônes et portraits : [tarkov.dev](https://tarkov.dev).
- Cartes : [the-hideout](https://github.com/the-hideout/tarkov-dev-svg-maps), licence CC BY-NC-SA 4.0.
  Elles ne sont pas livrées avec l'appli : elles sont téléchargées à l'exécution, pour un usage non
  commercial.
- Histoire et compétences : l'appli ne recopie aucun texte du wiki Escape from Tarkov ; elle renvoie
  vers ses pages par des liens.

Détail des licences : `THIRD_PARTY_NOTICES.md`.

## Mises à jour

L'appli vérifie les nouvelles versions dans les Releases GitHub, te prévient, et ne télécharge
qu'après ton clic. Le fichier est contrôlé par empreinte SHA-256 avant le remplacement.
