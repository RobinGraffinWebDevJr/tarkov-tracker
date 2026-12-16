# Droits d'exploitation : état des lieux

Relevé du 14/12/2026. Ce n'est pas un avis juridique. « Vérifié » veut dire lu à la source ;
« rapporté » veut dire lu dans un résultat de recherche, sans ouvrir la page officielle.

## En bref

| Élément                                    | Usage par l'appli             | Droits                                    | Risque         |
| ------------------------------------------ | ----------------------------- | ----------------------------------------- | -------------- |
| Code de l'appli                            | Publié sous MIT               | À nous                                    | Aucun          |
| Textes du wiki (histoire, compétences)     | **Retirés** (liens seulement) | CC BY-NC-SA (rapporté)                    | Résolu         |
| Cartes SVG tarkov.dev                      | Téléchargées à l'exécution    | CC BY-NC-SA 4.0 (vérifié)                 | Moyen          |
| Tuiles, icônes d'objets, portraits de boss | Téléchargés à l'exécution     | Aucune licence trouvée ; contenu du jeu   | Moyen          |
| Données de jeu (noms, quêtes, prix)        | Téléchargées à l'exécution    | Aucune condition trouvée ; contenu du jeu | Faible à moyen |
| Nom « Tarkov Tracker »                     | Nom de l'appli et du dépôt    | « Tarkov » est une marque de Battlestate  | **À trancher** |
| Lecture des logs, capture d'écran, overlay | Fonctions optionnelles        | Règles de Battlestate non lues            | **Inconnu**    |
| API TarkovTracker.org                      | Import à la demande           | CGU 5.1 (vérifié), pas d'exception écrite | Moyen          |
| Polices, Tesseract, modèle français        | Livrés                        | OFL 1.1 et Apache 2.0                     | Aucun          |

## Zones d'ombre

### 1. Contenu du wiki dans le paquet : résolu

Les textes rédigés d'après le wiki (résumés, étapes, conseils, effets de compétences, règles) ont été
retirés de `src/shared/story/` et de `src/shared/skills.ts`. Il reste le squelette propre à l'appli :
identifiants, noms officiels français (tarkov.dev), ordre, maps, positions mesurées, seuils chiffrés
(maîtrise d'armes, points par niveau) et des liens vers les pages du wiki. Le dépôt courant et
l'exécutable ne contiennent plus de texte du wiki.

À savoir : l'historique git garde les anciens textes. Les conditions de SignPath visent les
composants livrés et le dépôt courant ; si cela devait poser problème, il faudrait réécrire
l'historique (non fait). `THIRD_PARTY_NOTICES.md` liste les contenus tiers, et `LICENSE` et
`README.md` précisent que MIT ne couvre que le code.

### 2. Cartes SVG

Le [dépôt des cartes](https://github.com/the-hideout/tarkov-dev-svg-maps) est en CC BY-NC-SA 4.0
et interdit l'usage dans des logiciels de triche (vérifié). L'appli est gratuite et n'est pas un
outil de triche. Elle doit créditer les auteurs et rester non commerciale : pas de publicité, de
version payante ni de dons en échange de fonctions tant que ces cartes sont utilisées.

### 3. Images du jeu et portraits de boss

Les icônes d'objets et les portraits appartiennent à Battlestate. tarkov.dev les distribue, mais
aucune licence pour les réutiliser n'a été trouvée. L'appli les télécharge sans les redistribuer, ce
qui limite le risque sans le supprimer. Le choix d'un portrait de boss comme icône de l'appli est
l'usage le plus exposé ; l'icône par défaut est un dessin original. Les captures de
`docs/screenshots/` montrent ces icônes.

### 4. Nom

Battlestate défend sa marque « Tarkov » : en 2026, le projet SP-Tarkov a fermé après une mise en
demeure visant notamment son nom (rapporté par la presse). Ce projet modifiait le jeu, ce que cette
appli ne fait pas. Par ailleurs « TarkovTracker » est déjà le nom d'un site existant, ce qui prête à
confusion.

### 5. Règles du jeu

Le contrat de licence de Battlestate n'a pas pu être lu (pages introuvables). On ne sait donc pas ce
qu'il dit de la lecture des logs, de la capture d'écran ni des fenêtres par-dessus le jeu. L'appli ne
lit pas la mémoire du jeu et n'y injecte rien. À faire : écrire à Battlestate.

### 6. API TarkovTracker.org

Les [conditions](https://tarkovtracker.org/terms-of-service) interdisent l'accès automatisé sans
accord écrit (section 5.1). L'API à jeton vise clairement les outils tiers. À faire : demander une
confirmation aux mainteneurs.

## Non vérifié

Conditions de `json.tarkov.dev` et `assets.tarkov.dev` (aucune page trouvée), page de licence du
wiki (accès refusé), contrat de Battlestate, licence du mod ManimalTerminal (dite MIT dans le code).

## Ordre conseillé avant de candidater chez SignPath

1. ~~Décider du sort des textes du wiki (point 1)~~ : fait.
2. Écrire à SignPath, à Battlestate et aux mainteneurs de TarkovTracker.org.
3. ~~Ajouter une notice des contenus tiers~~ : `THIRD_PARTY_NOTICES.md`.
